import { ConflictException } from "@nestjs/common";
import type { Prisma } from "@prisma/client";
import type { PrismaService } from "../prisma/prisma.service";

type Db = Prisma.TransactionClient | PrismaService;

function conflict(code: string, message: string) {
  return new ConflictException({ statusCode: 409, code, message });
}

/**
 * Where an athlete trains with a coach: the venue registered to the athlete's
 * community, provided the coach serves that community's neighborhood and the
 * venue has an open court for the sport. Throws (409, with a code) otherwise.
 * Checkout and booking both use this, so nobody can pay for what they can't
 * book.
 */
export async function requireBookingVenue(
  db: Db,
  input: {
    communityId: string | null;
    coachProfileId: string;
    sportId: string;
  },
) {
  if (!input.communityId) {
    throw conflict(
      "ATHLETE_COMMUNITY_REQUIRED",
      "Choose the athlete's community (locality) first",
    );
  }
  const community = await db.community.findUnique({
    where: { id: input.communityId },
    include: {
      venue: {
        include: {
          sportsSupported: {
            where: { sportId: input.sportId },
            include: {
              facilities: {
                include: { availability: true },
                orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
              },
            },
          },
        },
      },
    },
  });
  const serves = community
    ? await db.coachServiceableArea.findUnique({
        where: {
          coachProfileId_neighborhoodId: {
            coachProfileId: input.coachProfileId,
            neighborhoodId: community.neighborhoodId,
          },
        },
        select: { id: true },
      })
    : null;
  if (!serves) {
    throw conflict(
      "COACH_NOT_IN_AREA",
      "This coach doesn't coach in the athlete's neighborhood",
    );
  }
  const venue = community?.venue;
  if (!venue) {
    throw conflict(
      "NO_VENUE_IN_COMMUNITY",
      "There is no venue in the athlete's community yet",
    );
  }
  const facilities = venue.sportsSupported.flatMap((s) => s.facilities);
  const open = facilities.some((facility) =>
    facility.availability.some(
      (day) => !day.isClosed && day.openTime && day.closeTime,
    ),
  );
  if (!open) {
    throw conflict(
      "NO_FACILITY",
      "The venue has no court with opening hours for this sport yet",
    );
  }
  return { venueProfileId: venue.id, facilities };
}
