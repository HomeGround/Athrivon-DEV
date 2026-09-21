"use client";

import { ImageIcon, MapPin, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useDeleteAction, useSaveAction } from "@/hooks/use-save-action";
import {
  deleteCoverImage,
  deleteLogo,
  updateProfileHeader,
  uploadCoverImage,
  uploadLogo,
} from "@/lib/api/venue-profile";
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
import { cn, getInitials } from "@/lib/utils";
import { VenueContactInfoDialog } from "./venue-contact-info-dialog";
import type { City, VenueProfile } from "@/lib/api/types";

export function VenueProfileHeaderCard({
  profile,
  fullName,
  email,
  mobile,
  cityOptions,
}: {
  profile: VenueProfile;
  fullName: string;
  email: string;
  mobile: string | null;
  /** The platform's active city catalog, for the header's city picker. */
  cityOptions: City[];
}) {
  const [open, setOpen] = useState(false);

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
          {profile.logoUrl && <AvatarImage src={profile.logoUrl} alt={fullName} />}
          <AvatarFallback className="text-2xl">{getInitials(fullName)}</AvatarFallback>
        </Avatar>

        <div className="mt-4 space-y-1.5">
          <h1 className="text-2xl font-semibold text-foreground">{fullName}</h1>

          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-1 text-sm text-muted-foreground">
            {profile.addressCity && (
              <span className="flex items-center gap-1">
                <MapPin className="size-3.5" />
                {profile.addressCity}
              </span>
            )}
            {profile.addressCity && <span aria-hidden>·</span>}
            <VenueContactInfoDialog
              email={email}
              mobile={mobile}
              address={{
                street: profile.addressStreet,
                locality: profile.addressLocality,
                city: profile.addressCity,
                state: profile.addressState,
                country: profile.addressCountry,
                zipcode: profile.addressZipcode,
              }}
            />
          </div>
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
  profile: VenueProfile;
  cityOptions: City[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [cityId, setCityId] = useState(profile.cityId ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));
  const { deletingId, remove } = useDeleteAction("Remove this image?");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      Promise.all([
        logoFile ? uploadLogo(logoFile) : null,
        coverFile ? uploadCoverImage(coverFile) : null,
        updateProfileHeader({ cityId: cityId || null }),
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
            id="logo"
            label="Logo"
            currentUrl={profile.logoUrl}
            previewClassName="size-20 rounded-full object-cover"
            onFileSelected={setLogoFile}
            onRemove={() => remove("logo", deleteLogo)}
            removing={deletingId === "logo"}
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
