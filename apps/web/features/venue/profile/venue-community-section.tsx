"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionCard } from "@/features/dashboard/section-card";
import { CommunityPicker } from "@/features/shared/community-picker";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateCommunity } from "@/lib/api/venue-profile";
import type { Community, Neighborhood, VenueProfile } from "@/lib/api/types";

/** Which community this venue is. Athletes of that community can only book once it's set. */
export function VenueCommunitySection({
  profile,
  communityOptions,
  neighborhoodOptions,
}: {
  profile: VenueProfile;
  communityOptions: Community[];
  neighborhoodOptions: Neighborhood[];
}) {
  const [communityId, setCommunityId] = useState(profile.communityId ?? "");
  const [notListed, setNotListed] = useState(!profile.communityId && Boolean(profile.communityNameEntered));
  const [name, setName] = useState(profile.communityNameEntered ?? "");
  const { saving, saved, error, save } = useSaveAction();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() => updateCommunity(notListed ? { communityName: name.trim() } : { communityId }));
  }

  return (
    <SectionCard title="Community" subtitle="Athletes living here book their sessions at this venue">
      <form className="space-y-4" onSubmit={handleSubmit}>
        {notListed ? (
          <div className="space-y-2">
            <Label htmlFor="venue-community-name">Community name</Label>
            <Input
              id="venue-community-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              required
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="venue-community">Community</Label>
            <CommunityPicker
              id="venue-community"
              value={communityId}
              onChange={setCommunityId}
              communities={communityOptions}
              neighborhoods={neighborhoodOptions}
              emptyMessage="Not in our list. Tick the box below to type it."
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={notListed}
            onChange={(event) => setNotListed(event.target.checked)}
            className="size-4 shrink-0 rounded-sm border border-input"
          />
          My community isn&apos;t listed
        </label>

        {!profile.communityId && profile.communityNameEntered && (
          <p className="text-xs text-muted-foreground">
            &quot;{profile.communityNameEntered}&quot; is waiting for Athrivon to add it. Booking opens after that.
          </p>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving || (notListed ? !name.trim() : !communityId)}>
            {saving ? "Saving…" : saved ? "Saved" : "Save"}
          </Button>
          {error && <p className="text-xs font-medium text-destructive">{error}</p>}
        </div>
      </form>
    </SectionCard>
  );
}
