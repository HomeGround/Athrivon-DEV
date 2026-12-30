"use client";

import { ArrowLeft, Pencil, Plus, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useConfirmDeleteAction } from "@/hooks/use-save-action";
import { removeChildProfile } from "@/lib/api/athlete-profile";
import type { AthleteProfile, Community, Neighborhood } from "@/lib/api/types";
import { SectionCard } from "@/features/dashboard/section-card";
import { ChildProfileFormDialog } from "./child-profile-form-dialog";

/** Top-level page content for /dashboard/family — only reachable by parent accounts (see requireAthleteUser + the redirect in the page itself). */
export function FamilyManager({
  childProfiles,
  parentMobile,
  parentCommunityId,
  communityOptions,
  neighborhoodOptions,
}: {
  childProfiles: AthleteProfile[];
  /** The parent account's own mobile number — defaults a new child's emergency contact number. */
  parentMobile: string | null;
  /** The parent account's own community — defaults a new child's. */
  parentCommunityId: string | null;
  communityOptions: Community[];
  neighborhoodOptions: Neighborhood[];
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<AthleteProfile | null>(null);
  const { deletingId, requestDelete, dialogProps } = useConfirmDeleteAction(
    "Remove this profile?",
    "This can't be undone. Any of their bookings or registrations stay on record."
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 pb-16">
      <Link
        href="/dashboard/profile"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to profile
      </Link>

      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-foreground">My Family</h1>
        <p className="text-sm text-muted-foreground">
          Add a profile for each child so they can be booked in for sessions under your account.
        </p>
      </div>

      <SectionCard
        title="Child profiles"
        actions={
          <Button
            variant="secondary"
            size="icon-sm"
            className="shadow-md"
            aria-label="Add child profile"
            onClick={() => setAddOpen(true)}
          >
            <Plus />
          </Button>
        }
      >
        {childProfiles.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-muted-foreground">
            <Users className="size-8 opacity-50" />
            <p>No child profiles yet.</p>
            <p>Add one to book sessions on their behalf.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {childProfiles.map((profile) => (
              <div
                key={profile.id}
                className="flex items-center justify-between rounded-2xl border border-border/60 p-3"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="size-10">
                    <AvatarImage src={profile.avatarUrl ?? undefined} alt={profile.fullName} />
                    <AvatarFallback>{profile.fullName.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-foreground">{profile.fullName}</p>
                    {profile.headline && (
                      <p className="text-xs text-muted-foreground">{profile.headline}</p>
                    )}
                    {profile.gender && (
                      <p className="text-xs text-muted-foreground">{profile.gender}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Edit"
                    onClick={() => setEditing(profile)}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Remove"
                    disabled={deletingId === profile.id}
                    onClick={() => requestDelete(profile.id, () => removeChildProfile(profile.id))}
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <ChildProfileFormDialog
        key="add-child"
        open={addOpen}
        onOpenChange={setAddOpen}
        editing={null}
        parentMobile={parentMobile}
        parentCommunityId={parentCommunityId}
        communityOptions={communityOptions}
        neighborhoodOptions={neighborhoodOptions}
      />
      <ChildProfileFormDialog
        key={editing?.id ?? "edit-child"}
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        editing={editing}
        parentMobile={parentMobile}
        parentCommunityId={parentCommunityId}
        communityOptions={communityOptions}
        neighborhoodOptions={neighborhoodOptions}
      />
      <ConfirmDialog {...dialogProps} />
    </div>
  );
}
