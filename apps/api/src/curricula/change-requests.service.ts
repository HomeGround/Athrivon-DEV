import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  Prisma,
  type ChangeItemKind,
  type ChangeRequestStatus,
  type User,
} from "@prisma/client";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import { changeRequestDecisionEmail } from "./curricula-emails.templates";
import type {
  CreateChangeRequestDto,
  DecideChangeRequestDto,
} from "./dto/change-request.dto";
import {
  formatRange,
  parseOverrides,
  versionLabel,
  type VersionOverrides,
} from "./level-values";

type Db = Prisma.TransactionClient | PrismaService;
type UserWithCoach = User & { coachProfile: { id: string } | null };

const MINUTES_MAX = 600;
const SESSIONS_PER_WEEK_MAX = 14;

const requestInclude = {
  coachProfile: {
    select: {
      id: true,
      avatarPath: true,
      user: { select: { fullName: true, email: true } },
    },
  },
  program: {
    select: {
      id: true,
      name: true,
      levelNumber: true,
      tier: true,
      sport: { select: { id: true, name: true } },
      sportCurriculum: { select: { id: true, name: true } },
    },
  },
  baseVersion: { select: { id: true, major: true, minor: true } },
  resultVersion: { select: { id: true, major: true, minor: true } },
  items: {
    orderBy: { createdAt: "asc" },
    include: { skill: { select: { id: true, name: true } } },
  },
} satisfies Prisma.ProgramChangeRequestInclude;

type RequestWithRelations = Prisma.ProgramChangeRequestGetPayload<{
  include: typeof requestInclude;
}>;

/** Whole number inside [min, max] from user text, or a 400 naming the change. */
function parseWholeNumber(
  text: string,
  min: number,
  max: number,
  label: string,
): number {
  if (!/^\d+$/.test(text))
    throw new BadRequestException(`${label}: enter a whole number`);
  const value = Number(text);
  if (value < min || value > max) {
    throw new BadRequestException(
      `${label}: must be between ${min} and ${max}`,
    );
  }
  return value;
}

@Injectable()
export class ChangeRequestsService {
  private readonly logger = new Logger(ChangeRequestsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly storage: StorageService,
  ) {}

  // ======================================================================
  // Coach side
  // ======================================================================

  async createForCoach(
    user: UserWithCoach,
    programId: string,
    dto: CreateChangeRequestDto,
  ) {
    const coachProfileId = this.requireCoach(user);

    const assignment = await this.prisma.coachProgram.findUnique({
      where: { coachProfileId_programId: { coachProfileId, programId } },
      include: {
        program: true,
        currentVersion: true,
      },
    });
    if (!assignment || assignment.program.releaseStatus !== "RELEASED") {
      throw new NotFoundException("Level not found");
    }
    const level = assignment.program;

    const alreadyWaiting = await this.prisma.programChangeRequest.findFirst({
      where: { programId, coachProfileId, status: "WAITING" },
      select: { id: true },
    });
    if (alreadyWaiting) {
      throw new ConflictException(
        "You already have a change request waiting for the admin on this level",
      );
    }

    const baseVersion =
      assignment.currentVersion ??
      (await this.prisma.programVersion.findFirst({
        where: { programId, coachProfileId: null },
      }));
    if (!baseVersion)
      throw new InternalServerErrorException("This level has no version yet");
    const overrides = parseOverrides(baseVersion.overrides);

    const skills = await this.prisma.skill.findMany({
      where: {
        module: { curriculum: { programs: { some: { programId } } } },
        isActive: true,
      },
    });
    const skillById = new Map(skills.map((skill) => [skill.id, skill]));

    const seen = new Set<string>();
    const items: Prisma.ProgramChangeItemCreateWithoutRequestInput[] =
      dto.items.map((input, index) => {
        const label = `Change ${index + 1}`;
        const key = `${input.kind}:${input.skillId ?? ""}`;
        if (seen.has(key))
          throw new BadRequestException(
            `${label}: the same thing is changed twice`,
          );
        seen.add(key);

        if ((input.kind === "SKILL_TARGET") !== Boolean(input.skillId)) {
          throw new BadRequestException(
            input.kind === "SKILL_TARGET"
              ? `${label}: a skill benchmark change needs a skillId`
              : `${label}: skillId is only for skill benchmark changes`,
          );
        }

        let oldValue: string | null;
        let newValue = input.newValue;
        switch (input.kind) {
          case "SKILL_TARGET": {
            const skill = skillById.get(input.skillId as string);
            if (!skill)
              throw new BadRequestException(
                `${label}: that skill isn't part of this level`,
              );
            oldValue =
              overrides.skillTargets?.[skill.id] ?? skill.targetText ?? null;
            break;
          }
          case "SESSION_MINUTES": {
            newValue = String(
              parseWholeNumber(
                input.newValue,
                1,
                MINUTES_MAX,
                `${label} (session length)`,
              ),
            );
            oldValue =
              overrides.sessionMinutes != null
                ? String(overrides.sessionMinutes)
                : formatRange(level.sessionMinutesMin, level.sessionMinutesMax);
            break;
          }
          case "SESSIONS_PER_WEEK": {
            newValue = String(
              parseWholeNumber(
                input.newValue,
                1,
                SESSIONS_PER_WEEK_MAX,
                `${label} (sessions per week)`,
              ),
            );
            oldValue =
              overrides.sessionsPerWeek != null
                ? String(overrides.sessionsPerWeek)
                : formatRange(
                    level.sessionsPerWeekMin,
                    level.sessionsPerWeekMax,
                  );
            break;
          }
          case "PRICE": {
            newValue = String(
              parseWholeNumber(
                input.newValue,
                0,
                100_000_000,
                `${label} (price)`,
              ),
            );
            const current = overrides.priceMinor ?? level.priceMinor;
            oldValue = current == null ? null : String(current);
            break;
          }
        }
        if (oldValue === newValue) {
          throw new BadRequestException(
            `${label}: that is already the current value`,
          );
        }
        return {
          kind: input.kind,
          skill: input.skillId ? { connect: { id: input.skillId } } : undefined,
          oldValue,
          newValue,
        };
      });

    try {
      const created = await this.prisma.programChangeRequest.create({
        data: {
          programId,
          coachProfileId,
          baseVersionId: baseVersion.id,
          requestedByUserId: user.id,
          coachNote: dto.note || null,
          items: { create: items },
        },
        include: requestInclude,
      });
      return this.present(created);
    } catch (error) {
      // Two submissions racing: the partial unique index lets only one through.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new ConflictException(
          "You already have a change request waiting for the admin on this level",
        );
      }
      throw error;
    }
  }

  async listForCoach(user: UserWithCoach, status?: ChangeRequestStatus) {
    const coachProfileId = this.requireCoach(user);
    const requests = await this.prisma.programChangeRequest.findMany({
      where: { coachProfileId, status },
      orderBy: { createdAt: "desc" },
      include: requestInclude,
    });
    return requests.map((request) => this.present(request));
  }

  async getForCoach(user: UserWithCoach, id: string) {
    const coachProfileId = this.requireCoach(user);
    const request = await this.prisma.programChangeRequest.findFirst({
      where: { id, coachProfileId },
      include: requestInclude,
    });
    if (!request) throw new NotFoundException("Change request not found");
    return this.present(request);
  }

  // ======================================================================
  // Admin side
  // ======================================================================

  async listForAdmin(status?: ChangeRequestStatus) {
    const [grouped, requests] = await Promise.all([
      this.prisma.programChangeRequest.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      this.prisma.programChangeRequest.findMany({
        where: { status },
        orderBy: { createdAt: "desc" },
        include: requestInclude,
        take: 200,
      }),
    ]);
    const count = (s: ChangeRequestStatus) =>
      grouped.find((g) => g.status === s)?._count._all ?? 0;
    return {
      counts: {
        waiting: count("WAITING"),
        returned: count("RETURNED"),
        approved: count("APPROVED"),
      },
      items: requests.map((request) => this.present(request)),
    };
  }

  async getForAdmin(id: string) {
    const request = await this.prisma.programChangeRequest.findUnique({
      where: { id },
      include: requestInclude,
    });
    if (!request) throw new NotFoundException("Change request not found");

    const presented = this.present(request);
    if (request.status !== "WAITING") return presented;

    const [master, next] = await Promise.all([
      this.prisma.programVersion.findFirst({
        where: { programId: request.programId, coachProfileId: null },
        select: { major: true, minor: true },
      }),
      this.nextVersion(this.prisma, request.programId, request.coachProfileId),
    ]);
    return {
      ...presented,
      // For the "If approved, this becomes <coach>'s version (v1.1). Other coaches keep v1.0." line.
      nextVersion: versionLabel(next),
      adminVersion: master ? versionLabel(master) : null,
    };
  }

  async decide(admin: User, id: string, dto: DecideChangeRequestDto) {
    const note = dto.note?.trim() || null;
    if (dto.action === "SEND_BACK" && !note) {
      throw new BadRequestException(
        "Write a note to the coach when sending a request back",
      );
    }

    const result = await this.prisma.runInTransaction(async (tx) => {
      const request = await tx.programChangeRequest.findUnique({
        where: { id },
        include: requestInclude,
      });
      if (!request) throw new NotFoundException("Change request not found");
      if (request.status !== "WAITING") {
        throw new ConflictException(
          `This request was already ${request.status.toLowerCase()}`,
        );
      }

      // Every change needs a decision, and only this request's changes.
      const itemIds = new Set(request.items.map((item) => item.id));
      const decisions = new Map(dto.items.map((d) => [d.itemId, d.decision]));
      if (
        decisions.size !== dto.items.length ||
        decisions.size !== itemIds.size ||
        [...decisions.keys()].some((itemId) => !itemIds.has(itemId))
      ) {
        throw new BadRequestException(
          "Decide every change of this request exactly once",
        );
      }
      for (const [itemId, decision] of decisions) {
        await tx.programChangeItem.update({
          where: { id: itemId },
          data: { decision },
        });
      }

      let resultVersionId: string | null = null;
      let versionText: string | undefined;
      const accepted = request.items.filter(
        (item) => decisions.get(item.id) === "ACCEPTED",
      );

      if (dto.action === "APPROVE") {
        if (accepted.length === 0) {
          throw new BadRequestException(
            "Accept at least one change to approve — or send the request back",
          );
        }
        const base = await tx.programVersion.findUniqueOrThrow({
          where: { id: request.baseVersionId },
        });
        const overrides = this.applyAccepted(
          parseOverrides(base.overrides),
          accepted,
        );
        const next = await this.nextVersion(
          tx,
          request.programId,
          request.coachProfileId,
        );

        const version = await tx.programVersion.create({
          data: {
            programId: request.programId,
            coachProfileId: request.coachProfileId,
            major: next.major,
            minor: next.minor,
            parentVersionId: base.id,
            overrides: overrides as Prisma.InputJsonValue,
            createdByUserId: admin.id,
          },
        });
        resultVersionId = version.id;
        versionText = versionLabel(version);

        // The coach now teaches their own version (published state is unchanged).
        await tx.coachProgram.updateMany({
          where: {
            coachProfileId: request.coachProfileId,
            programId: request.programId,
          },
          data: { currentVersionId: version.id },
        });
      }

      // Claim it: only one decision can win if two admins act at once.
      const claimed = await tx.programChangeRequest.updateMany({
        where: { id, status: "WAITING" },
        data: {
          status: dto.action === "APPROVE" ? "APPROVED" : "RETURNED",
          adminNote: note,
          decidedByUserId: admin.id,
          decidedAt: new Date(),
          resultVersionId,
        },
      });
      if (claimed.count !== 1)
        throw new ConflictException(
          "This request was just decided by someone else",
        );

      const decided = await tx.programChangeRequest.findUniqueOrThrow({
        where: { id },
        include: requestInclude,
      });
      return { decided, request, accepted: accepted.length, versionText };
    });

    await this.notifyCoach(result.request, {
      approved: dto.action === "APPROVE",
      version: result.versionText,
      accepted: result.accepted,
      rejected: result.request.items.length - result.accepted,
      adminNote: note,
    });
    return this.present(result.decided);
  }

  // ======================================================================
  // Internals
  // ======================================================================

  private requireCoach(user: UserWithCoach): string {
    if (user.role !== "COACH" || !user.coachProfile) {
      throw new ForbiddenException("Coach account required");
    }
    return user.coachProfile.id;
  }

  /** The next version number for a coach on a level: one past the highest minor either they or the admin have. */
  private async nextVersion(db: Db, programId: string, coachProfileId: string) {
    const versions = await db.programVersion.findMany({
      where: { programId, OR: [{ coachProfileId: null }, { coachProfileId }] },
      select: { major: true, minor: true },
    });
    const major = 1;
    const minor =
      Math.max(
        0,
        ...versions.filter((v) => v.major === major).map((v) => v.minor),
      ) + 1;
    return { major, minor };
  }

  private applyAccepted(
    base: VersionOverrides,
    accepted: {
      kind: ChangeItemKind;
      skillId: string | null;
      newValue: string;
    }[],
  ): VersionOverrides {
    const next: VersionOverrides = {
      ...base,
      skillTargets: { ...(base.skillTargets ?? {}) },
    };
    for (const item of accepted) {
      if (item.kind === "SKILL_TARGET" && item.skillId)
        next.skillTargets![item.skillId] = item.newValue;
      else if (item.kind === "SESSION_MINUTES")
        next.sessionMinutes = Number(item.newValue);
      else if (item.kind === "SESSIONS_PER_WEEK")
        next.sessionsPerWeek = Number(item.newValue);
      else if (item.kind === "PRICE") next.priceMinor = Number(item.newValue);
    }
    if (Object.keys(next.skillTargets ?? {}).length === 0)
      delete next.skillTargets;
    return next;
  }

  /** Never throws: a failed email must not undo a decision that was saved. */
  private async notifyCoach(
    request: RequestWithRelations,
    outcome: {
      approved: boolean;
      version?: string;
      accepted: number;
      rejected: number;
      adminNote: string | null;
    },
  ) {
    try {
      const { subject, html } = changeRequestDecisionEmail({
        coachName: request.coachProfile.user.fullName,
        sportName: request.program.sport.name,
        levelName: request.program.name,
        ...outcome,
      });
      await this.email.send({
        to: request.coachProfile.user.email,
        subject,
        html,
      });
    } catch (error) {
      this.logger.error(
        `Could not email the coach about change request ${request.id}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  private present(request: RequestWithRelations) {
    return {
      id: request.id,
      status: request.status,
      coachNote: request.coachNote,
      adminNote: request.adminNote,
      createdAt: request.createdAt,
      decidedAt: request.decidedAt,
      changeCount: request.items.length,
      coach: {
        coachProfileId: request.coachProfile.id,
        name: request.coachProfile.user.fullName,
        email: request.coachProfile.user.email,
        avatarUrl: this.storage.buildPublicUrl(request.coachProfile.avatarPath),
      },
      level: {
        id: request.program.id,
        name: request.program.name,
        levelNumber: request.program.levelNumber,
        tier: request.program.tier,
        sport: request.program.sport,
        curriculum: request.program.sportCurriculum,
      },
      baseVersion: versionLabel(request.baseVersion),
      resultVersion: request.resultVersion
        ? versionLabel(request.resultVersion)
        : null,
      items: request.items.map((item) => ({
        id: item.id,
        kind: item.kind,
        skillId: item.skillId,
        skillName: item.skill?.name ?? null,
        oldValue: item.oldValue,
        newValue: item.newValue,
        decision: item.decision,
      })),
    };
  }
}
