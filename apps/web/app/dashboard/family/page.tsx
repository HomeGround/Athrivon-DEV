import { redirect } from "next/navigation";
import { FamilyManager } from "@/features/athlete/family/family-manager";
import { requireAthleteUser } from "@/lib/auth/session";

export default async function FamilyPage() {
  const user = await requireAthleteUser();

  // Non-parent athletes have no child profiles and can't add any — see the
  // note on User.isParent in schema.prisma.
  if (!user.isParent) redirect("/dashboard/profile");

  return (
    <FamilyManager
      childProfiles={user.childProfiles}
      parentMobile={user.mobile}
      parentCommunityVenueName={user.selfProfile.communityVenueName}
    />
  );
}
