import { ConflictException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

/** Fields to write when a venue is linked to a catalog community. */
export function linkedCommunity(community: {
  id: string;
  neighborhood: { cityId: string };
}) {
  return {
    communityId: community.id,
    cityId: community.neighborhood.cityId,
    communityNameEntered: null,
    communityReviewRequestedAt: null,
    communityLinkedAt: new Date(),
  };
}

/** Fields to write when the venue's name isn't in the catalog yet. */
export function communityToReview(name: string) {
  return {
    communityId: null,
    communityNameEntered: name,
    communityReviewRequestedAt: new Date(),
    communityLinkedAt: null,
  };
}

/** One venue account per community: turns the unique-index error into a 409. */
export function rethrowCommunityTaken(error: unknown): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new ConflictException({
      statusCode: 409,
      code: "COMMUNITY_TAKEN",
      message: "Another venue account is already registered for this community",
    });
  }
  throw error;
}
