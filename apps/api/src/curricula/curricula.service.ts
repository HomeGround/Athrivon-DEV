import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { StorageService } from "../storage/storage.service";
import type {
  AssignCoachDto,
  CoachSearchQueryDto,
  CreateCurriculumDto,
  CreateLevelDto,
  ReplaceSkillsDto,
  SkillInputDto,
  UpdateCurriculumDto,
  UpdateLevelDto,
} from "./dto/curricula.dto";
import { formatRange, levelStatus, versionLabel } from "./level-values";

type Db = Prisma.TransactionClient | PrismaService;

const TIER_LABEL: Record<string, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  TOURNAMENT: "Tournament",
};

// Defaults for the hidden backing stage when a draft level has no numbers yet
// (the stage's columns are required; the level's own columns are optional).
const STAGE_DEFAULT_WEEKS = 1;
const STAGE_DEFAULT_SESSIONS_PER_WEEK = 1;
const STAGE_DEFAULT_SESSION_MINUTES = 60;

// Moves skill / level numbers out of the way while they are re-assigned, so
// the unique (parent, position) indexes never collide mid-update.
const TEMP_OFFSET = 1_000_000;

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}
function isForeignKeyViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  );
}

/** Both bounds or neither, and min <= max. */
function assertRange(
  label: string,
  min: number | null | undefined,
  max: number | null | undefined,
) {
  if ((min == null) !== (max == null)) {
    throw new BadRequestException(
      `${label}: give both a minimum and a maximum (or neither)`,
    );
  }
  if (min != null && max != null && max < min) {
    throw new BadRequestException(
      `${label}: the maximum can't be lower than the minimum`,
    );
  }
}

@Injectable()
export class CurriculaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  // ======================================================================
  // Curricula
  // ======================================================================

  /** Sports with whether each already has an active curriculum — for the "New curriculum" sport picker. */
  async listSports() {
    const [sports, active] = await Promise.all([
      this.prisma.sport.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      this.prisma.sportCurriculum.findMany({
        where: { isArchived: false },
        select: { id: true, sportId: true },
      }),
    ]);
    const bySport = new Map(active.map((c) => [c.sportId, c.id]));
    return sports.map((sport) => ({
      id: sport.id,
      name: sport.name,
      slug: sport.slug,
      curriculumId: bySport.get(sport.id) ?? null,
    }));
  }

  async list(includeArchived = false) {
    const [curricula, waiting, oldest] = await Promise.all([
      this.prisma.sportCurriculum.findMany({
        where: includeArchived ? {} : { isArchived: false },
        orderBy: { createdAt: "asc" },
        include: {
          sport: { select: { id: true, name: true, slug: true } },
          levels: {
            orderBy: { levelNumber: "asc" },
            select: {
              id: true,
              name: true,
              levelNumber: true,
              tier: true,
              releaseStatus: true,
              coaches: { select: { coachProfileId: true, publishedAt: true } },
            },
          },
        },
      }),
      this.prisma.programChangeRequest.count({ where: { status: "WAITING" } }),
      this.prisma.programChangeRequest.findFirst({
        where: { status: "WAITING" },
        orderBy: { createdAt: "asc" },
        include: {
          coachProfile: { select: { user: { select: { fullName: true } } } },
          program: {
            select: {
              name: true,
              levelNumber: true,
              sport: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    return {
      pendingChangeRequests: {
        count: waiting,
        oldest: oldest
          ? {
              id: oldest.id,
              coachName: oldest.coachProfile.user.fullName,
              sportName: oldest.program.sport.name,
              levelName: oldest.program.name,
              createdAt: oldest.createdAt,
            }
          : null,
      },
      curricula: curricula.map((curriculum) => {
        const levels = curriculum.levels.map((level) => ({
          id: level.id,
          name: level.name,
          levelNumber: level.levelNumber,
          tier: level.tier,
          status: levelStatus(level.releaseStatus, level.coaches),
        }));
        const coachIds = new Set(
          curriculum.levels.flatMap((level) =>
            level.coaches.map((c) => c.coachProfileId),
          ),
        );
        return {
          id: curriculum.id,
          name: curriculum.name,
          description: curriculum.description,
          isArchived: curriculum.isArchived,
          sport: curriculum.sport,
          createdAt: curriculum.createdAt,
          levelCount: levels.length,
          counts: {
            draft: levels.filter((l) => l.status === "DRAFT").length,
            released: levels.filter((l) => l.status === "RELEASED").length,
            live: levels.filter((l) => l.status === "LIVE").length,
          },
          coachCount: coachIds.size,
          levels,
        };
      }),
    };
  }

  async get(id: string) {
    const curriculum = await this.prisma.sportCurriculum.findUnique({
      where: { id },
      include: {
        sport: { select: { id: true, name: true, slug: true } },
        levels: {
          orderBy: { levelNumber: "asc" },
          include: {
            coaches: { select: { coachProfileId: true, publishedAt: true } },
            changeRequests: {
              where: { status: "WAITING" },
              select: { id: true },
            },
          },
        },
      },
    });
    if (!curriculum) throw new NotFoundException("Curriculum not found");

    const skillCounts = await this.skillCountsFor(
      curriculum.levels.map((l) => l.id),
    );
    const levels = curriculum.levels.map((level) => ({
      id: level.id,
      levelNumber: level.levelNumber,
      name: level.name,
      tier: level.tier,
      status: levelStatus(level.releaseStatus, level.coaches),
      skillCount: skillCounts.get(level.id) ?? 0,
      sessionsPerWeek: formatRange(
        level.sessionsPerWeekMin,
        level.sessionsPerWeekMax,
      ),
      sessionMinutes: formatRange(
        level.sessionMinutesMin,
        level.sessionMinutesMax,
      ),
      durationWeeks: level.durationWeeks,
      priceMinor: level.priceMinor,
      coachCount: level.coaches.length,
      pendingChangeRequests: level.changeRequests.length,
    }));

    return {
      id: curriculum.id,
      name: curriculum.name,
      description: curriculum.description,
      isArchived: curriculum.isArchived,
      sport: curriculum.sport,
      createdAt: curriculum.createdAt,
      levelCount: levels.length,
      skillCount: levels.reduce((sum, l) => sum + l.skillCount, 0),
      coachCount: new Set(
        curriculum.levels.flatMap((l) =>
          l.coaches.map((c) => c.coachProfileId),
        ),
      ).size,
      levels,
    };
  }

  async create(adminUserId: string, dto: CreateCurriculumDto) {
    const sport = await this.prisma.sport.findFirst({
      where: { id: dto.sportId, isActive: true },
    });
    if (!sport) throw new BadRequestException("Unknown or inactive sport");
    try {
      const created = await this.prisma.sportCurriculum.create({
        data: {
          sportId: sport.id,
          name: dto.name,
          description: dto.description || null,
          createdByUserId: adminUserId,
        },
      });
      return this.get(created.id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          `${sport.name} already has a curriculum — each sport has one`,
        );
      }
      throw error;
    }
  }

  async update(id: string, dto: UpdateCurriculumDto) {
    await this.requireCurriculum(id);
    await this.prisma.sportCurriculum.update({
      where: { id },
      data: {
        name: dto.name,
        description:
          dto.description === undefined ? undefined : dto.description || null,
      },
    });
    return this.get(id);
  }

  /** Archiving frees the sport for a new curriculum. Blocked while any level is live. */
  async archive(id: string) {
    const curriculum = await this.requireCurriculum(id);
    if (curriculum.isArchived) throw new ConflictException("Already archived");
    const live = await this.prisma.coachProgram.count({
      where: { program: { sportCurriculumId: id }, publishedAt: { not: null } },
    });
    if (live > 0) {
      throw new ConflictException(
        "A coach has published a level of this curriculum — it can't be archived while live",
      );
    }
    await this.prisma.sportCurriculum.update({
      where: { id },
      data: { isArchived: true },
    });
    return this.get(id);
  }

  // ======================================================================
  // Levels
  // ======================================================================

  async getLevel(levelId: string) {
    const level = await this.prisma.program.findFirst({
      where: { id: levelId, sportCurriculumId: { not: null } },
      include: {
        sport: { select: { id: true, name: true } },
        sportCurriculum: { select: { id: true, name: true } },
        coaches: {
          orderBy: { createdAt: "asc" },
          include: {
            coachProfile: {
              select: {
                id: true,
                avatarPath: true,
                user: { select: { fullName: true, email: true } },
                programChangeRequests: {
                  where: { programId: levelId },
                  orderBy: { createdAt: "desc" },
                  take: 1,
                  select: {
                    id: true,
                    status: true,
                    createdAt: true,
                    _count: { select: { items: true } },
                  },
                },
              },
            },
            currentVersion: { select: { major: true, minor: true } },
          },
        },
        versions: {
          where: { coachProfileId: null },
          select: { id: true, major: true, minor: true },
        },
      },
    });
    if (!level) throw new NotFoundException("Level not found");

    const { curriculumId, moduleId } = await this.backingIds(
      this.prisma,
      levelId,
    );
    const skills = await this.prisma.skill.findMany({
      where: { moduleId },
      orderBy: { sortOrder: "asc" },
    });
    const master = level.versions[0] ?? null;

    return {
      id: level.id,
      curriculum: level.sportCurriculum,
      sport: level.sport,
      levelNumber: level.levelNumber,
      name: level.name,
      description: level.description,
      tier: level.tier,
      status: levelStatus(level.releaseStatus, level.coaches),
      releaseStatus: level.releaseStatus,
      releasedAt: level.releasedAt,
      version: master ? versionLabel(master) : null,
      sessionsPerWeek: {
        min: level.sessionsPerWeekMin,
        max: level.sessionsPerWeekMax,
        text: formatRange(level.sessionsPerWeekMin, level.sessionsPerWeekMax),
      },
      sessionMinutes: {
        min: level.sessionMinutesMin,
        max: level.sessionMinutesMax,
        text: formatRange(level.sessionMinutesMin, level.sessionMinutesMax),
      },
      durationWeeks: level.durationWeeks,
      priceMinor: level.priceMinor,
      currency: level.currency,
      curriculumStageId: curriculumId,
      skills: skills.map((skill) => ({
        id: skill.id,
        name: skill.name,
        targetText: skill.targetText,
        description: skill.description,
        sortOrder: skill.sortOrder,
        isActive: skill.isActive,
      })),
      skillCount: skills.filter((s) => s.isActive).length,
      coaches: level.coaches.map((assignment) => {
        const latest = assignment.coachProfile.programChangeRequests[0] ?? null;
        const waiting = latest?.status === "WAITING";
        return {
          coachProfileId: assignment.coachProfileId,
          name: assignment.coachProfile.user.fullName,
          email: assignment.coachProfile.user.email,
          avatarUrl: this.storage.buildPublicUrl(
            assignment.coachProfile.avatarPath,
          ),
          assignedAt: assignment.createdAt,
          publishedAt: assignment.publishedAt,
          // REVIEW: a change request is waiting. LIVE: published. ASSIGNED: not published yet.
          status: waiting
            ? "REVIEW"
            : assignment.publishedAt
              ? "LIVE"
              : "ASSIGNED",
          version: assignment.currentVersion
            ? versionLabel(assignment.currentVersion)
            : master
              ? versionLabel(master)
              : null,
          pendingRequest:
            waiting && latest
              ? {
                  id: latest.id,
                  createdAt: latest.createdAt,
                  changeCount: latest._count.items,
                }
              : null,
        };
      }),
    };
  }

  async createLevel(curriculumId: string, dto: CreateLevelDto) {
    const curriculum = await this.requireCurriculum(curriculumId);
    if (curriculum.isArchived)
      throw new ConflictException("This curriculum is archived");
    assertRange(
      "Sessions per week",
      dto.sessionsPerWeekMin,
      dto.sessionsPerWeekMax,
    );
    assertRange("Session length", dto.sessionMinutesMin, dto.sessionMinutesMax);
    this.assertSkillNames(dto.skills ?? []);

    const levelId = await this.prisma.runInTransaction(async (tx) => {
      const last = await tx.program.aggregate({
        where: { sportCurriculumId: curriculumId },
        _max: { levelNumber: true },
      });
      const levelNumber = (last._max.levelNumber ?? 0) + 1;

      const level = await tx.program.create({
        data: {
          sportId: curriculum.sportId,
          sportCurriculumId: curriculumId,
          levelNumber,
          name: dto.name,
          level: TIER_LABEL[dto.tier],
          tier: dto.tier,
          description: dto.description || null,
          durationWeeks: dto.durationWeeks ?? null,
          priceMinor: dto.priceMinor ?? null,
          sessionsPerWeekMin: dto.sessionsPerWeekMin ?? null,
          sessionsPerWeekMax: dto.sessionsPerWeekMax ?? null,
          sessionMinutesMin: dto.sessionMinutesMin ?? null,
          sessionMinutesMax: dto.sessionMinutesMax ?? null,
        },
      });

      // The hidden stage + module that hold this level's skills.
      const stage = await tx.curriculum.create({
        data: {
          sportId: curriculum.sportId,
          name: dto.name,
          description: dto.description || null,
          weeks: dto.durationWeeks ?? STAGE_DEFAULT_WEEKS,
          sessionsPerWeek:
            dto.sessionsPerWeekMin ?? STAGE_DEFAULT_SESSIONS_PER_WEEK,
          sessionMinutes:
            dto.sessionMinutesMin ?? STAGE_DEFAULT_SESSION_MINUTES,
        },
      });
      await tx.programCurriculum.create({
        data: { programId: level.id, curriculumId: stage.id, sortOrder: 0 },
      });
      const module = await tx.curriculumModule.create({
        data: {
          curriculumId: stage.id,
          name: "Skills",
          level: levelNumber,
          sortOrder: 0,
        },
      });
      const skills = dto.skills ?? [];
      if (skills.length > 0) {
        await tx.skill.createMany({
          data: skills.map((skill, index) => ({
            moduleId: module.id,
            curriculumId: stage.id,
            name: skill.name,
            targetText: skill.targetText || null,
            description: skill.description || null,
            sortOrder: index,
          })),
        });
      }
      return level.id;
    });

    return this.getLevel(levelId);
  }

  async updateLevel(levelId: string, dto: UpdateLevelDto) {
    const level = await this.requireLevel(levelId);

    const merged = {
      spwMin:
        dto.sessionsPerWeekMin === undefined
          ? level.sessionsPerWeekMin
          : dto.sessionsPerWeekMin,
      spwMax:
        dto.sessionsPerWeekMax === undefined
          ? level.sessionsPerWeekMax
          : dto.sessionsPerWeekMax,
      smMin:
        dto.sessionMinutesMin === undefined
          ? level.sessionMinutesMin
          : dto.sessionMinutesMin,
      smMax:
        dto.sessionMinutesMax === undefined
          ? level.sessionMinutesMax
          : dto.sessionMinutesMax,
      weeks:
        dto.durationWeeks === undefined
          ? level.durationWeeks
          : dto.durationWeeks,
    };
    assertRange("Sessions per week", merged.spwMin, merged.spwMax);
    assertRange("Session length", merged.smMin, merged.smMax);

    await this.prisma.runInTransaction(async (tx) => {
      await tx.program.update({
        where: { id: levelId },
        data: {
          name: dto.name,
          tier: dto.tier,
          level: dto.tier ? TIER_LABEL[dto.tier] : undefined,
          description:
            dto.description === undefined ? undefined : dto.description || null,
          durationWeeks: dto.durationWeeks,
          priceMinor: dto.priceMinor,
          sessionsPerWeekMin: dto.sessionsPerWeekMin,
          sessionsPerWeekMax: dto.sessionsPerWeekMax,
          sessionMinutesMin: dto.sessionMinutesMin,
          sessionMinutesMax: dto.sessionMinutesMax,
        },
      });
      // Keep the hidden stage's numbers in step (lower bounds).
      const { curriculumId } = await this.backingIds(tx, levelId);
      await tx.curriculum.update({
        where: { id: curriculumId },
        data: {
          name: dto.name,
          description:
            dto.description === undefined ? undefined : dto.description || null,
          weeks: merged.weeks ?? STAGE_DEFAULT_WEEKS,
          sessionsPerWeek: merged.spwMin ?? STAGE_DEFAULT_SESSIONS_PER_WEEK,
          sessionMinutes: merged.smMin ?? STAGE_DEFAULT_SESSION_MINUTES,
        },
      });
    });
    return this.getLevel(levelId);
  }

  /** New order for ALL levels of a curriculum: renumbers them 1..n. */
  async reorderLevels(curriculumId: string, levelIds: string[]) {
    await this.requireCurriculum(curriculumId);
    const levels = await this.prisma.program.findMany({
      where: { sportCurriculumId: curriculumId },
      select: { id: true },
    });
    const existing = new Set(levels.map((l) => l.id));
    if (
      levelIds.length !== existing.size ||
      new Set(levelIds).size !== levelIds.length ||
      levelIds.some((id) => !existing.has(id))
    ) {
      throw new BadRequestException(
        "levelIds must list every level of this curriculum exactly once",
      );
    }
    await this.prisma.runInTransaction((tx) =>
      this.renumber(tx, curriculumId, levelIds),
    );
    return this.get(curriculumId);
  }

  /** Draft levels only — and only if nothing was ever attached to them. Later levels move up. */
  async deleteLevel(levelId: string) {
    const level = await this.requireLevel(levelId);
    if (level.releaseStatus !== "DRAFT") {
      throw new ConflictException(
        "Only draft levels can be deleted — set it back to draft first",
      );
    }
    const curriculumId = level.sportCurriculumId as string;
    try {
      await this.prisma.runInTransaction(async (tx) => {
        const { curriculumId: stageId } = await this.backingIds(tx, levelId);
        await tx.program.delete({ where: { id: levelId } });
        await tx.curriculum.delete({ where: { id: stageId } });
        const remaining = await tx.program.findMany({
          where: { sportCurriculumId: curriculumId },
          orderBy: { levelNumber: "asc" },
          select: { id: true },
        });
        await this.renumber(
          tx,
          curriculumId,
          remaining.map((l) => l.id),
        );
      });
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new ConflictException(
          "This level already has coaches, purchases, change requests or skill results attached, so it can't be deleted",
        );
      }
      throw error;
    }
    return this.get(curriculumId);
  }

  // ======================================================================
  // Skills
  // ======================================================================

  /**
   * Replaces a level's skill list: the payload IS the new list, in order.
   * Items with an id keep their identity (and all athlete history); items
   * without one are new; existing skills that are missing are deleted — or
   * hidden instead when they already have results or are named in a change
   * request, so history is never lost.
   */
  async replaceSkills(levelId: string, dto: ReplaceSkillsDto) {
    await this.requireLevel(levelId);
    this.assertSkillNames(dto.skills);
    const { curriculumId, moduleId } = await this.backingIds(
      this.prisma,
      levelId,
    );

    await this.prisma.runInTransaction(async (tx) => {
      const existing = await tx.skill.findMany({ where: { moduleId } });
      const existingById = new Map(existing.map((skill) => [skill.id, skill]));

      const keptIds = new Set<string>();
      for (const input of dto.skills) {
        if (!input.id) continue;
        if (!existingById.has(input.id)) {
          throw new BadRequestException(
            `Skill ${input.id} doesn't belong to this level`,
          );
        }
        if (keptIds.has(input.id))
          throw new BadRequestException(`Skill ${input.id} is listed twice`);
        keptIds.add(input.id);
      }

      // Park every row far away from the final positions.
      await tx.skill.updateMany({
        where: { moduleId },
        data: { sortOrder: { increment: TEMP_OFFSET } },
      });

      // Existing skills that were dropped: delete if unused, otherwise hide.
      const dropped = existing.filter((skill) => !keptIds.has(skill.id));
      let hiddenPosition = dto.skills.length;
      for (const skill of dropped) {
        const used =
          (await tx.skillResult.count({ where: { skillId: skill.id } })) +
          (await tx.athleteSkillStatus.count({
            where: { skillId: skill.id },
          })) +
          (await tx.programChangeItem.count({ where: { skillId: skill.id } }));
        if (used > 0) {
          await tx.skill.update({
            where: { id: skill.id },
            data: { isActive: false, sortOrder: hiddenPosition++ },
          });
        } else {
          await tx.skill.delete({ where: { id: skill.id } });
        }
      }

      // Previously hidden skills that were not re-listed stay hidden, after the visible ones.
      // (They are already in `dropped` if they weren't kept, so nothing more to do.)

      for (const [index, input] of dto.skills.entries()) {
        if (input.id) {
          await tx.skill.update({
            where: { id: input.id },
            data: {
              name: input.name,
              targetText: input.targetText || null,
              // Clients that don't send sub-skills keep them.
              description:
                input.description === undefined
                  ? undefined
                  : input.description || null,
              isActive: true,
              sortOrder: index,
            },
          });
        } else {
          await tx.skill.create({
            data: {
              moduleId,
              curriculumId,
              name: input.name,
              targetText: input.targetText || null,
              description: input.description || null,
              sortOrder: index,
            },
          });
        }
      }
    });
    return this.getLevel(levelId);
  }

  // ======================================================================
  // Release
  // ======================================================================

  /**
   * Makes draft levels available to the coaches an admin assigns. Every level
   * must be ready (a tier and at least one skill) or nothing is released.
   * The first release also creates the admin's own version, v1.0.
   */
  async release(adminUserId: string, curriculumId: string, levelIds: string[]) {
    await this.requireCurriculum(curriculumId);
    const levels = await this.prisma.program.findMany({
      where: { sportCurriculumId: curriculumId, id: { in: levelIds } },
    });
    if (levels.length !== new Set(levelIds).size) {
      throw new BadRequestException(
        "Some levels don't belong to this curriculum",
      );
    }

    const problems: { levelId: string; name: string; problems: string[] }[] =
      [];
    for (const level of levels) {
      if (level.releaseStatus === "RELEASED") continue;
      const found: string[] = [];
      const { moduleId } = await this.backingIds(this.prisma, level.id);
      const skills = await this.prisma.skill.count({
        where: { moduleId, isActive: true },
      });
      if (skills === 0) found.push("Add at least one skill");
      if (found.length)
        problems.push({ levelId: level.id, name: level.name, problems: found });
    }
    if (problems.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        code: "LEVELS_NOT_READY",
        message: "Some levels aren't ready to release",
        levels: problems,
      });
    }

    const released: string[] = [];
    await this.prisma.runInTransaction(async (tx) => {
      for (const level of levels) {
        if (level.releaseStatus === "RELEASED") continue;
        await tx.program.update({
          where: { id: level.id },
          data: { releaseStatus: "RELEASED", releasedAt: new Date() },
        });
        const hasMaster = await tx.programVersion.findFirst({
          where: { programId: level.id, coachProfileId: null },
          select: { id: true },
        });
        if (!hasMaster) {
          await tx.programVersion.create({
            data: {
              programId: level.id,
              major: 1,
              minor: 0,
              createdByUserId: adminUserId,
            },
          });
        }
        released.push(level.id);
      }
    });
    return { released, curriculum: await this.get(curriculumId) };
  }

  /** Back to draft. Not allowed once a coach has published it or while a change request waits. */
  async unrelease(levelId: string) {
    const level = await this.requireLevel(levelId);
    if (level.releaseStatus === "DRAFT") return this.getLevel(levelId);
    const [published, waiting] = await Promise.all([
      this.prisma.coachProgram.count({
        where: { programId: levelId, publishedAt: { not: null } },
      }),
      this.prisma.programChangeRequest.count({
        where: { programId: levelId, status: "WAITING" },
      }),
    ]);
    if (published > 0)
      throw new ConflictException(
        "A coach has published this level, so it can't go back to draft",
      );
    if (waiting > 0)
      throw new ConflictException("Decide the waiting change request first");
    await this.prisma.program.update({
      where: { id: levelId },
      data: { releaseStatus: "DRAFT", releasedAt: null },
    });
    return this.getLevel(levelId);
  }

  // ======================================================================
  // Coaches on a level
  // ======================================================================

  /** Coaches an admin can pick from. */
  async searchCoaches(query: CoachSearchQueryDto) {
    const coaches = await this.prisma.coachProfile.findMany({
      where: {
        user: query.q
          ? {
              OR: [
                { fullName: { contains: query.q, mode: "insensitive" } },
                { email: { contains: query.q, mode: "insensitive" } },
              ],
            }
          : undefined,
        sports: query.sportId
          ? { some: { sportId: query.sportId } }
          : undefined,
      },
      take: query.limit ?? 30,
      orderBy: { user: { fullName: "asc" } },
      select: {
        id: true,
        avatarPath: true,
        user: { select: { fullName: true, email: true } },
        city: { select: { name: true } },
        sports: { select: { sport: { select: { id: true, name: true } } } },
      },
    });
    return coaches.map((coach) => ({
      coachProfileId: coach.id,
      name: coach.user.fullName,
      email: coach.user.email,
      avatarUrl: this.storage.buildPublicUrl(coach.avatarPath),
      city: coach.city?.name ?? null,
      sports: coach.sports.map((s) => s.sport),
    }));
  }

  async assignCoach(adminUserId: string, levelId: string, dto: AssignCoachDto) {
    const level = await this.requireLevel(levelId);
    const coach = await this.prisma.coachProfile.findUnique({
      where: { id: dto.coachProfileId },
      select: { id: true, sports: { select: { sportId: true } } },
    });
    if (!coach) throw new NotFoundException("Coach not found");
    if (!coach.sports.some((s) => s.sportId === level.sportId)) {
      throw new BadRequestException("This coach doesn't coach this sport");
    }
    try {
      await this.prisma.coachProgram.create({
        data: {
          coachProfileId: coach.id,
          programId: levelId,
          assignedByUserId: adminUserId,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException(
          "This coach is already assigned to the level",
        );
      throw error;
    }
    return this.getLevel(levelId);
  }

  async unassignCoach(levelId: string, coachProfileId: string) {
    await this.requireLevel(levelId);
    const assignment = await this.prisma.coachProgram.findUnique({
      where: {
        coachProfileId_programId: { coachProfileId, programId: levelId },
      },
    });
    if (!assignment)
      throw new NotFoundException("This coach isn't assigned to the level");

    const [activePurchases, waiting] = await Promise.all([
      this.prisma.programPurchase.count({
        where: {
          programId: levelId,
          coachProfileId,
          status: { in: ["PENDING_PAYMENT", "ACTIVE"] },
        },
      }),
      this.prisma.programChangeRequest.count({
        where: { programId: levelId, coachProfileId, status: "WAITING" },
      }),
    ]);
    if (activePurchases > 0) {
      throw new ConflictException(
        "Athletes are enrolled with this coach on this level, so the coach can't be removed",
      );
    }
    if (waiting > 0)
      throw new ConflictException(
        "Decide this coach's waiting change request first",
      );

    await this.prisma.coachProgram.delete({ where: { id: assignment.id } });
    return this.getLevel(levelId);
  }

  // ======================================================================
  // Internals
  // ======================================================================

  private async requireCurriculum(id: string) {
    const curriculum = await this.prisma.sportCurriculum.findUnique({
      where: { id },
    });
    if (!curriculum) throw new NotFoundException("Curriculum not found");
    return curriculum;
  }

  /** A level is a program that belongs to a curriculum — plain legacy programs are not managed here. */
  private async requireLevel(id: string) {
    const level = await this.prisma.program.findFirst({
      where: { id, sportCurriculumId: { not: null } },
    });
    if (!level) throw new NotFoundException("Level not found");
    return level;
  }

  /** The hidden stage and module that hold a level's skills. */
  private async backingIds(db: Db, levelId: string) {
    const link = await db.programCurriculum.findFirst({
      where: { programId: levelId },
      orderBy: { sortOrder: "asc" },
      select: {
        curriculumId: true,
        curriculum: {
          select: {
            modules: {
              orderBy: { sortOrder: "asc" },
              take: 1,
              select: { id: true },
            },
          },
        },
      },
    });
    const moduleId = link?.curriculum.modules[0]?.id;
    if (!link || !moduleId) {
      throw new InternalServerErrorException(
        "This level is missing its skill container",
      );
    }
    return { curriculumId: link.curriculumId, moduleId };
  }

  private async skillCountsFor(
    levelIds: string[],
  ): Promise<Map<string, number>> {
    if (levelIds.length === 0) return new Map();
    const links = await this.prisma.programCurriculum.findMany({
      where: { programId: { in: levelIds } },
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

  /** Assigns level numbers 1..n in the given order (two steps so the unique index never collides). */
  private async renumber(
    tx: Prisma.TransactionClient,
    curriculumId: string,
    orderedIds: string[],
  ) {
    await tx.program.updateMany({
      where: { sportCurriculumId: curriculumId },
      data: { levelNumber: { increment: TEMP_OFFSET } },
    });
    for (const [index, id] of orderedIds.entries()) {
      await tx.program.update({
        where: { id },
        data: { levelNumber: index + 1 },
      });
      const link = await tx.programCurriculum.findFirst({
        where: { programId: id },
        select: { curriculumId: true },
      });
      if (link) {
        await tx.curriculumModule.updateMany({
          where: { curriculumId: link.curriculumId },
          data: { level: index + 1 },
        });
      }
    }
  }

  private assertSkillNames(skills: SkillInputDto[]) {
    if (skills.some((skill) => !skill.name?.trim())) {
      throw new BadRequestException("Every skill needs a name");
    }
  }
}
