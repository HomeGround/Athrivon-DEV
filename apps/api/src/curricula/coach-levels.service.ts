import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import type { Prisma, User } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  effectiveValues,
  levelStatus,
  parseOverrides,
  versionLabel,
} from "./level-values";

type UserWithCoach = User & { coachProfile: { id: string } | null };

const assignmentInclude = {
  program: {
    include: {
      sport: { select: { id: true, name: true } },
      sportCurriculum: { select: { id: true, name: true, description: true } },
      versions: {
        where: { coachProfileId: null },
        select: { id: true, major: true, minor: true, overrides: true },
      },
    },
  },
  currentVersion: true,
} satisfies Prisma.CoachProgramInclude;

type Assignment = Prisma.CoachProgramGetPayload<{
  include: typeof assignmentInclude;
}>;

/** The levels an admin released to the signed-in coach, as that coach sees them (their own approved changes applied). */
@Injectable()
export class CoachLevelsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: UserWithCoach) {
    const coachProfileId = this.requireCoach(user);
    const assignments = await this.prisma.coachProgram.findMany({
      where: {
        coachProfileId,
        program: {
          sportCurriculumId: { not: null },
          releaseStatus: "RELEASED",
        },
      },
      include: assignmentInclude,
      orderBy: [
        { program: { sportCurriculumId: "asc" } },
        { program: { levelNumber: "asc" } },
      ],
    });
    if (assignments.length === 0) return [];

    const programIds = assignments.map((a) => a.programId);
    const [skillCounts, waiting] = await Promise.all([
      this.skillCounts(programIds),
      this.prisma.programChangeRequest.findMany({
        where: {
          coachProfileId,
          programId: { in: programIds },
          status: "WAITING",
        },
        select: {
          id: true,
          programId: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      }),
    ]);
    const waitingByProgram = new Map(waiting.map((w) => [w.programId, w]));

    return assignments.map((assignment) =>
      this.present(
        assignment,
        skillCounts.get(assignment.programId) ?? 0,
        waitingByProgram.get(assignment.programId),
      ),
    );
  }

  async get(user: UserWithCoach, programId: string) {
    const coachProfileId = this.requireCoach(user);
    const assignment = await this.requireAssignment(coachProfileId, programId);

    const [skills, waiting, lastDecided] = await Promise.all([
      this.prisma.skill.findMany({
        where: {
          module: { curriculum: { programs: { some: { programId } } } },
          isActive: true,
        },
        orderBy: { sortOrder: "asc" },
      }),
      this.prisma.programChangeRequest.findFirst({
        where: { coachProfileId, programId, status: "WAITING" },
        select: {
          id: true,
          createdAt: true,
          _count: { select: { items: true } },
        },
      }),
      this.prisma.programChangeRequest.findFirst({
        where: {
          coachProfileId,
          programId,
          status: { in: ["RETURNED", "APPROVED"] },
        },
        orderBy: { decidedAt: "desc" },
        select: { id: true, status: true, adminNote: true, decidedAt: true },
      }),
    ]);

    const overrides = parseOverrides(this.versionFor(assignment).overrides);
    return {
      ...this.present(assignment, skills.length, waiting ?? undefined),
      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        sortOrder: skill.sortOrder,
        // Sub-skills, one per line: Athrivon's, not changed per coach.
        description: skill.description,
        // What this coach's version says; adminTargetText is the original.
        targetText: overrides.skillTargets?.[skill.id] ?? skill.targetText,
        adminTargetText: skill.targetText,
        changedByCoach: overrides.skillTargets?.[skill.id] !== undefined,
      })),
      lastDecision: lastDecided,
    };
  }

  /** Makes the level live for this coach. Needs the admin's price and cycle length to be set. */
  async publish(user: UserWithCoach, programId: string) {
    const coachProfileId = this.requireCoach(user);
    const assignment = await this.requireAssignment(coachProfileId, programId);
    if (assignment.publishedAt) return this.get(user, programId);

    const overrides = parseOverrides(this.versionFor(assignment).overrides);
    const values = effectiveValues(assignment.program, overrides);
    const missing: string[] = [];
    if (values.priceMinor == null) missing.push("a price");
    if (values.durationWeeks == null) missing.push("a cycle length");
    if (missing.length > 0) {
      throw new ConflictException(
        `The admin hasn't set ${missing.join(" and ")} for this level yet`,
      );
    }

    const waiting = await this.prisma.programChangeRequest.count({
      where: { coachProfileId, programId, status: "WAITING" },
    });
    if (waiting > 0) {
      throw new ConflictException(
        "You have a change request waiting for the admin — publish once it's decided",
      );
    }

    const master = assignment.program.versions[0];
    if (!master)
      throw new InternalServerErrorException("This level has no version yet");
    await this.prisma.coachProgram.update({
      where: { id: assignment.id },
      data: {
        publishedAt: new Date(),
        currentVersionId: assignment.currentVersionId ?? master.id,
      },
    });
    return this.get(user, programId);
  }

  // ----------------------------------------------------------------------

  private requireCoach(user: UserWithCoach): string {
    if (user.role !== "COACH" || !user.coachProfile) {
      throw new ForbiddenException("Coach account required");
    }
    return user.coachProfile.id;
  }

  private async requireAssignment(
    coachProfileId: string,
    programId: string,
  ): Promise<Assignment> {
    const assignment = await this.prisma.coachProgram.findFirst({
      where: {
        coachProfileId,
        programId,
        program: {
          sportCurriculumId: { not: null },
          releaseStatus: "RELEASED",
        },
      },
      include: assignmentInclude,
    });
    if (!assignment) throw new NotFoundException("Level not found");
    return assignment;
  }

  /** The version this coach is on: their own, or the admin's v1.0. */
  private versionFor(assignment: Assignment) {
    const version = assignment.currentVersion ?? assignment.program.versions[0];
    if (!version)
      throw new InternalServerErrorException("This level has no version yet");
    return version;
  }

  private async skillCounts(
    programIds: string[],
  ): Promise<Map<string, number>> {
    const links = await this.prisma.programCurriculum.findMany({
      where: { programId: { in: programIds } },
      select: { programId: true, curriculumId: true },
    });
    const grouped = await this.prisma.skill.groupBy({
      by: ["curriculumId"],
      where: {
        curriculumId: { in: links.map((l) => l.curriculumId) },
        isActive: true,
      },
      _count: { _all: true },
    });
    const byStage = new Map(
      grouped.map((g) => [g.curriculumId, g._count._all]),
    );
    return new Map(
      links.map((l) => [l.programId, byStage.get(l.curriculumId) ?? 0]),
    );
  }

  private present(
    assignment: Assignment,
    skillCount: number,
    waiting?: { id: string; createdAt: Date; _count: { items: number } },
  ) {
    const { program } = assignment;
    const version = this.versionFor(assignment);
    if (program.releaseStatus !== "RELEASED")
      throw new BadRequestException("Level is not released");
    const values = effectiveValues(program, parseOverrides(version.overrides));
    return {
      programId: program.id,
      sport: program.sport,
      curriculum: program.sportCurriculum,
      levelNumber: program.levelNumber,
      name: program.name,
      description: program.description,
      tier: program.tier,
      // LIVE once the coach published; REVIEW while a change request waits; otherwise NOT_PUBLISHED.
      status: waiting
        ? "REVIEW"
        : levelStatus(program.releaseStatus, [
              { publishedAt: assignment.publishedAt },
            ]) === "LIVE"
          ? "LIVE"
          : "NOT_PUBLISHED",
      publishedAt: assignment.publishedAt,
      version: versionLabel(version),
      skillCount,
      price: {
        // What the coach will charge, and the admin's original for comparison.
        priceMinor: values.priceMinor,
        adminPriceMinor: values.adminPriceMinor,
        currency: program.currency,
      },
      durationWeeks: values.durationWeeks,
      sessionsPerWeek: values.sessionsPerWeek,
      sessionMinutes: values.sessionMinutes,
      pendingRequest: waiting
        ? {
            id: waiting.id,
            createdAt: waiting.createdAt,
            changeCount: waiting._count.items,
          }
        : null,
    };
  }
}
