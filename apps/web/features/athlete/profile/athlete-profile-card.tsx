"use client";

import Link from "next/link";
import { Check, MapPin, Pencil, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { SectionCard } from "@/features/dashboard/section-card";
import { ImageUploadField } from "@/features/dashboard/image-upload-field";
import { AddressFieldset, type AddressFields } from "@/features/athlete/address-fieldset";
import { GENDER_OPTIONS } from "@/features/athlete/gender-options";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  deleteAthleteAvatar,
  deleteAthleteCoverImage,
  updateAthleteProfile,
  uploadAthleteAvatar,
  uploadAthleteCoverImage,
} from "@/lib/api/athlete-profile";
import { getInitials } from "@/lib/utils";
import type { AthleteProfile, Community } from "@/lib/api/types";

/** Top-level page content for /dashboard/profile when signed in as an athlete — the account holder's own profile, plus a link into My Family for parent accounts. */
export function AthleteProfileCard({
  profile,
  email,
  mobile,
  isParent,
  childCount,
  communityOptions,
}: {
  profile: AthleteProfile;
  email: string;
  mobile: string | null;
  isParent: boolean;
  childCount: number;
  /** The platform's active community catalog, for the Community/Venue name picker — free text is still allowed when nothing matches. */
  communityOptions: Community[];
}) {
  const [headerDialogOpen, setHeaderDialogOpen] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [dateOfBirth, setDateOfBirth] = useState(profile.dateOfBirth?.slice(0, 10) ?? "");
  const [gender, setGender] = useState(profile.gender ?? "");
  const [address, setAddress] = useState<AddressFields>({
    street: profile.addressStreet,
    locality: profile.addressLocality,
    city: profile.addressCity,
    state: profile.addressState,
    country: profile.addressCountry,
    zipcode: profile.addressZipcode,
  });
  const [communityVenueName, setCommunityVenueName] = useState(profile.communityVenueName ?? "");
  const communityNames = useMemo(
    () => Array.from(new Set(communityOptions.map((community) => community.name))),
    [communityOptions]
  );
  const { saving, saved, error, save } = useSaveAction();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      updateAthleteProfile(profile.id, {
        fullName: fullName.trim(),
        dateOfBirth: dateOfBirth || null,
        gender: gender.trim() || null,
        addressStreet: address.street?.trim() || null,
        addressLocality: address.locality?.trim() || null,
        addressCity: address.city?.trim() || null,
        addressState: address.state?.trim() || null,
        addressCountry: address.country?.trim() || null,
        addressZipcode: address.zipcode?.trim() || null,
        communityVenueName: communityVenueName.trim() || null,
      })
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 pb-16 pt-8">
      <div className="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
        <div
          className="relative h-28 w-full bg-muted sm:h-36"
          style={
            profile.coverImageUrl
              ? { backgroundImage: `url(${profile.coverImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
              : undefined
          }
        >
          {!profile.coverImageUrl && (
            <div className="noise-overlay absolute inset-0 bg-gradient-to-br from-primary/30 via-muted to-muted opacity-60" />
          )}

          <EditHeaderDialog profile={profile} open={headerDialogOpen} onOpenChange={setHeaderDialogOpen}>
            <DialogTrigger
              render={
                <Button
                  variant="secondary"
                  size="icon-sm"
                  className="absolute top-3 right-3 shadow-md"
                  aria-label="Edit profile header"
                />
              }
            >
              <Pencil />
            </DialogTrigger>
          </EditHeaderDialog>
        </div>

        <div className="px-6 pb-6 sm:px-8">
          <Avatar className="-mt-12 size-24 border-4 border-card sm:-mt-14 sm:size-28">
            <AvatarImage src={profile.avatarUrl ?? undefined} alt={profile.fullName} />
            <AvatarFallback className="text-2xl">{getInitials(profile.fullName)}</AvatarFallback>
          </Avatar>

          <div className="mt-4 space-y-1.5">
            <h1 className="text-2xl font-semibold text-foreground">{profile.fullName}</h1>
            {profile.headline && (
              <p className="text-sm font-medium text-muted-foreground">{profile.headline}</p>
            )}
            <p className="text-sm text-muted-foreground">{email}</p>
            {profile.addressCity && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="size-3.5" />
                {profile.addressCity}
              </span>
            )}
          </div>
        </div>
      </div>

      {isParent && (
        <SectionCard title="Family">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {childCount === 0
                ? "No child profiles yet."
                : `${childCount} child ${childCount === 1 ? "profile" : "profiles"}.`}
            </p>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/dashboard/family" />}
            >
              <Users className="size-4" />
              Manage
            </Button>
          </div>
        </SectionCard>
      )}

      <form className="space-y-6" onSubmit={handleSubmit}>
        <SectionCard title="Personal details" subtitle="Your info and how to reach you">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="athlete-name" required>
                Full name
              </Label>
              <Input
                id="athlete-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="athlete-email">Email</Label>
                <Input id="athlete-email" value={email} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="athlete-mobile">Mobile</Label>
                <Input id="athlete-mobile" value={mobile ?? ""} disabled />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="athlete-dob">Date of birth</Label>
                <Input
                  id="athlete-dob"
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
          </div>
        </SectionCard>

        <SectionCard title="Address" subtitle="Where you're based, and where you train">
          <div className="space-y-4">
            <AddressFieldset idPrefix="athlete-address" value={address} onChange={setAddress} />

            <div className="space-y-2">
              <Label htmlFor="athlete-community-venue">Community/Venue name</Label>
              <Combobox
                value={communityVenueName}
                onValueChange={(value) => setCommunityVenueName(value ?? "")}
                inputValue={communityVenueName}
                onInputValueChange={(value) => setCommunityVenueName(value)}
                items={communityNames}
                autoHighlight
              >
                <ComboboxInputGroup>
                  <ComboboxInput
                    id="athlete-community-venue"
                    placeholder="Start typing to search, or enter your own"
                  />
                  <ComboboxIcon />
                </ComboboxInputGroup>
                <ComboboxContent>
                  <ComboboxEmpty>Not in our list — what you&apos;ve typed will still be saved.</ComboboxEmpty>
                  <ComboboxList>
                    {(item: string) => (
                      <ComboboxItem key={item} value={item}>
                        {item}
                      </ComboboxItem>
                    )}
                  </ComboboxList>
                </ComboboxContent>
              </Combobox>
            </div>
          </div>
        </SectionCard>

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? (
              "Saving…"
            ) : saved ? (
              <>
                <Check className="size-4" />
                Saved
              </>
            ) : (
              "Save changes"
            )}
          </Button>
          {error && <p className="text-xs font-medium text-destructive">{error}</p>}
        </div>
      </form>
    </div>
  );
}

function EditHeaderDialog({
  profile,
  open,
  onOpenChange,
  children,
}: {
  profile: AthleteProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));
  const { deletingId, remove } = useDeleteAction("Remove this image?");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      Promise.all([
        avatarFile ? uploadAthleteAvatar(profile.id, avatarFile) : null,
        coverFile ? uploadAthleteCoverImage(profile.id, coverFile) : null,
        updateAthleteProfile(profile.id, { headline: headline.trim() || null }),
      ])
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile header</DialogTitle>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <ImageUploadField
            id="athlete-avatar"
            label="Avatar"
            currentUrl={profile.avatarUrl}
            previewClassName="size-20 rounded-full object-cover"
            onFileSelected={setAvatarFile}
            onRemove={() => remove("avatar", () => deleteAthleteAvatar(profile.id))}
            removing={deletingId === "avatar"}
          />

          <ImageUploadField
            id="athlete-cover"
            label="Cover image"
            currentUrl={profile.coverImageUrl}
            previewClassName="h-24 w-full rounded-lg object-cover"
            onFileSelected={setCoverFile}
            onRemove={() => remove("cover", () => deleteAthleteCoverImage(profile.id))}
            removing={deletingId === "cover"}
          />

          <div className="space-y-2">
            <Label htmlFor="athlete-headline">Headline</Label>
            <Input
              id="athlete-headline"
              placeholder="e.g. Under-14 State-level Badminton player"
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
            />
          </div>

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
