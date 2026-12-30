import { redirect } from "next/navigation";
import { FamilyManager } from "@/features/athlete/family/family-manager";
import { fetchCommunities, fetchNeighborhoods } from "@/lib/api/catalog";
import { requireAthleteUser } from "@/lib/auth/session";

export default async function FamilyPage() {
  const [user, communityOptions, neighborhoodOptions] = await Promise.all([
    requireAthleteUser(),
    fetchCommunities(),
    fetchNeighborhoods(),
  ]);

  // Non-parent athletes have no child profiles and can't add any — see the
  // note on User.isParent in schema.prisma.
  if (!user.isParent) redirect("/dashboard/profile");

  return (
    <FamilyManager
      childProfiles={user.childProfiles}
      parentMobile={user.mobile}
      parentCommunityId={user.selfProfile.communityId}
      communityOptions={communityOptions}
      neighborhoodOptions={neighborhoodOptions}
    />
  );
}
