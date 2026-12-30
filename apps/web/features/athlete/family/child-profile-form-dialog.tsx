"use client";

import { useState, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  addChildProfile,
  deleteAthleteAvatar,
  updateAthleteProfile,
  uploadAthleteAvatar,
  type AthleteProfileInput,
} from "@/lib/api/athlete-profile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ImageUploadField } from "@/features/dashboard/image-upload-field";
import { CommunityPicker } from "@/features/shared/community-picker";
import { GENDER_OPTIONS } from "@/features/athlete/gender-options";
import type { AthleteProfile, Community, Neighborhood } from "@/lib/api/types";

/** Add/edit dialog for a child profile — only reachable from FamilyManager, which itself only renders for parent accounts. No address fields here — a child is assumed to live at the parent's own address, collected on the parent's own profile. */
export function ChildProfileFormDialog({
  open,
  onOpenChange,
  editing,
  parentMobile,
  parentCommunityId,
  communityOptions,
  neighborhoodOptions,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AthleteProfile | null;
  /** The parent account's own mobile number — defaults a new child's emergency contact number (still freely editable) rather than leaving it blank. */
  parentMobile: string | null;
  /** The parent account's own community — defaults a new child's (still editable), since a child trains wherever the parent already listed. */
  parentCommunityId: string | null;
  communityOptions: Community[];
  neighborhoodOptions: Neighborhood[];
}) {
  const [fullName, setFullName] = useState(editing?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(editing?.dateOfBirth?.slice(0, 10) ?? "");
  const [gender, setGender] = useState(editing?.gender ?? "");
  const [communityId, setCommunityId] = useState(
    editing ? (editing.communityId ?? "") : (parentCommunityId ?? "")
  );
  const [headline, setHeadline] = useState(editing?.headline ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(editing?.emergencyPhone ?? parentMobile ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));
  const { deletingId, remove } = useDeleteAction("Remove this photo?");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: AthleteProfileInput = {
      fullName: fullName.trim(),
      dateOfBirth: dateOfBirth || null,
      gender: gender.trim() || null,
      communityId: communityId || null,
      headline: headline.trim() || null,
      emergencyPhone: emergencyPhone.trim() || null,
    };

    void save(() =>
      editing
        ? Promise.all([
            updateAthleteProfile(editing.id, input),
            avatarFile ? uploadAthleteAvatar(editing.id, avatarFile) : null,
          ])
        : addChildProfile({ ...input, fullName: input.fullName! })
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit child profile" : "Add child profile"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {editing && (
            <ImageUploadField
              id="child-avatar"
              label="Photo"
              currentUrl={editing.avatarUrl}
              previewClassName="size-20 rounded-full object-cover"
              onFileSelected={setAvatarFile}
              onRemove={() => remove("avatar", () => deleteAthleteAvatar(editing.id))}
              removing={deletingId === "avatar"}
            />
          )}

          <div className="space-y-2">
            <Label htmlFor="child-name" required>
              Full name
            </Label>
            <Input
              id="child-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Child's full name"
              required
            />
          </div>

          {editing && (
            <div className="space-y-2">
              <Label htmlFor="child-headline">Headline</Label>
              <Input
                id="child-headline"
                placeholder="e.g. Under-10 Tennis player"
                value={headline}
                onChange={(event) => setHeadline(event.target.value)}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="child-dob">Date of birth</Label>
              <Input
                id="child-dob"
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <Select
                value={gender}
                onValueChange={(value) => setGender(value ?? "")}
                items={GENDER_OPTIONS.map((option) => ({ value: option, label: option }))}
              >
                <SelectTrigger className="h-11 w-full justify-between">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  {GENDER_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="child-community-venue">Community/Venue</Label>
            <CommunityPicker
              id="child-community-venue"
              value={communityId}
              onChange={setCommunityId}
              communities={communityOptions}
              neighborhoods={neighborhoodOptions}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="child-emergency-phone">Emergency contact number</Label>
            <Input
              id="child-emergency-phone"
              type="tel"
              value={emergencyPhone}
              onChange={(event) => setEmergencyPhone(event.target.value)}
              placeholder="Optional"
            />
          </div>

          {!editing && (
            <p className="text-xs text-muted-foreground">
              You can add a photo and headline once this profile is created.
            </p>
          )}

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
