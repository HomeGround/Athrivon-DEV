"use client";

import { Briefcase, ImageIcon, MapPin, Pencil, Star, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  deleteAvatar,
  deleteCoverImage,
  updateProfileHeader,
  uploadAvatar,
  uploadCoverImage,
} from "@/lib/api/coach-profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import { demoStudentsCoachedCount } from "@/mocks/testimonials";
import { cn, getInitials } from "@/lib/utils";
import { ContactInfoDialog } from "./contact-info-dialog";
import type { City, CoachProfile } from "@/lib/api/types";

function currentExperience(profile: CoachProfile) {
  const ongoing = profile.experiences.filter((experience) => !experience.endDate);
  if (ongoing.length === 0) return null;
  return ongoing.sort(
    (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  )[0];
}

function ratingSummary(profile: CoachProfile) {
  const reviewCount = profile.feedback.length;
  if (reviewCount === 0) return { average: 0, reviewCount: 0 };
  const average =
    profile.feedback.reduce((sum, row) => sum + row.overallRating, 0) / reviewCount;
  return { average, reviewCount };
}

export function ProfileHeaderCard({
  profile,
  fullName,
  email,
  mobile,
  cityOptions,
}: {
  profile: CoachProfile;
  fullName: string;
  email: string;
  mobile: string | null;
  /** The platform's active city catalog, for the header's city picker. */
  cityOptions: City[];
}) {
  const [open, setOpen] = useState(false);
  const currentJob = currentExperience(profile);
  const rating = ratingSummary(profile);

  return (
    <div className="overflow-hidden rounded-3xl bg-card ring-1 ring-foreground/10">
      <div
        className="relative h-36 w-full bg-muted sm:h-48"
        style={
          profile.coverImageUrl
            ? { backgroundImage: `url(${profile.coverImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" }
            : undefined
        }
      >
        {!profile.coverImageUrl && (
          <div className="noise-overlay absolute inset-0 bg-gradient-to-br from-primary/30 via-muted to-muted opacity-60" />
        )}

        <EditHeaderDialog
          profile={profile}
          cityOptions={cityOptions}
          open={open}
          onOpenChange={setOpen}
        >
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
          {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={fullName} />}
          <AvatarFallback className="text-2xl">{getInitials(fullName)}</AvatarFallback>
        </Avatar>

        <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold text-foreground">{fullName}</h1>
            {profile.headline && (
              <p className="text-sm font-medium text-muted-foreground">{profile.headline}</p>
            )}

            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-1 text-sm text-muted-foreground">
              {profile.primaryAddressCity && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {profile.primaryAddressCity}
                </span>
              )}
              {profile.primaryAddressCity && <span aria-hidden>·</span>}
              <ContactInfoDialog
                email={email}
                mobile={mobile}
                primaryAddress={{
                  street: profile.primaryAddressStreet,
                  locality: profile.primaryAddressLocality,
                  city: profile.primaryAddressCity,
                  state: profile.primaryAddressState,
                  country: profile.primaryAddressCountry,
                  zipcode: profile.primaryAddressZipcode,
                }}
                temporaryAddress={{
                  street: profile.temporaryAddressStreet,
                  locality: profile.temporaryAddressLocality,
                  city: profile.temporaryAddressCity,
                  state: profile.temporaryAddressState,
                  country: profile.temporaryAddressCountry,
                  zipcode: profile.temporaryAddressZipcode,
                }}
              />
            </div>

            <div className="flex items-center gap-1.5 pt-0.5">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className={
                      index < Math.round(rating.average)
                        ? "size-3.5 fill-amber-400 text-amber-400"
                        : "size-3.5 text-muted-foreground/30"
                    }
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-foreground">
                {rating.average.toFixed(1)}
              </span>
              <span className="text-sm text-muted-foreground">
                ({rating.reviewCount} reviews)
              </span>
            </div>

            <p className="pt-0.5 text-sm font-semibold text-primary">
              {demoStudentsCoachedCount} students coached
            </p>
          </div>

          {currentJob && (
            <div className="flex items-center gap-3 sm:w-64 sm:shrink-0">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
                <Briefcase className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {currentJob.organization}
                </p>
                <p className="text-xs text-muted-foreground">{currentJob.title}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
const IMAGE_MAX_BYTES = 10 * 1024 * 1024;

function validateImageFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Only JPEG, PNG, or WEBP images are allowed";
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return "Image must be 10MB or smaller";
  }
  return null;
}

function ImageUploadField({
  id,
  label,
  currentUrl,
  previewClassName,
  onFileSelected,
  onRemove,
  removing,
}: {
  id: string;
  label: string;
  currentUrl: string | null;
  previewClassName: string;
  onFileSelected: (file: File | null) => void;
  onRemove?: () => void;
  removing?: boolean;
}) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Revoke the object URL when it's replaced or the dialog unmounts, so we
  // don't leak blob references for images the user picked but never saved.
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    if (!file) {
      setPreview(null);
      setError(null);
      onFileSelected(null);
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      onFileSelected(null);
      event.target.value = "";
      return;
    }

    setError(null);
    setPreview(URL.createObjectURL(file));
    onFileSelected(file);
  }

  const displayUrl = preview ?? currentUrl;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {currentUrl && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 gap-1 px-2 text-xs text-destructive hover:text-destructive"
            disabled={removing}
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
            {removing ? "Removing…" : "Remove"}
          </Button>
        )}
      </div>

      {displayUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={displayUrl} alt="" className={previewClassName} />
      ) : (
        <div className={cn(previewClassName, "flex items-center justify-center bg-muted text-muted-foreground")}>
          <ImageIcon className="size-6" />
        </div>
      )}

      <Input id={id} type="file" accept={IMAGE_ACCEPT} onChange={handleChange} />
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  );
}

function EditHeaderDialog({
  profile,
  cityOptions,
  open,
  onOpenChange,
  children,
}: {
  profile: CoachProfile;
  cityOptions: City[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const [cityId, setCityId] = useState(profile.cityId ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));
  const { deletingId, remove } = useDeleteAction("Remove this image?");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      Promise.all([
        avatarFile ? uploadAvatar(avatarFile) : null,
        coverFile ? uploadCoverImage(coverFile) : null,
        updateProfileHeader({ headline: headline || null, cityId: cityId || null }),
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
            id="avatar"
            label="Avatar"
            currentUrl={profile.avatarUrl}
            previewClassName="size-20 rounded-full object-cover"
            onFileSelected={setAvatarFile}
            onRemove={() => remove("avatar", deleteAvatar)}
            removing={deletingId === "avatar"}
          />

          <ImageUploadField
            id="cover"
            label="Cover image"
            currentUrl={profile.coverImageUrl}
            previewClassName="h-24 w-full rounded-lg object-cover"
            onFileSelected={setCoverFile}
            onRemove={() => remove("cover", deleteCoverImage)}
            removing={deletingId === "cover"}
          />

          <div className="space-y-2">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              placeholder="e.g. National-level Badminton Coach | 10+ years"
              value={headline}
              onChange={(event) => setHeadline(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>City</Label>
            <Select
              value={cityId}
              onValueChange={(value) => setCityId(value ?? "")}
              // base-ui's Select.Value shows the raw cityId in the trigger
              // unless `items` is given to look the label up from.
              items={cityOptions.map((option) => ({ value: option.id, label: option.name }))}
            >
              <SelectTrigger className="h-11 w-full justify-between">
                <SelectValue placeholder="Select a city" />
              </SelectTrigger>
              <SelectContent>
                {cityOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
