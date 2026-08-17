"use client";

import { Briefcase, MapPin, Pencil, Star } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateProfileHeader } from "@/lib/api/coach-profile";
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
import { demoRatingSummary, demoStudentsCoachedCount } from "@/mocks/testimonials";
import { getInitials } from "@/lib/utils";
import { ContactInfoDialog } from "./contact-info-dialog";
import type { CoachProfile } from "@/lib/api/types";

function currentExperience(profile: CoachProfile) {
  const ongoing = profile.experiences.filter((experience) => !experience.endDate);
  if (ongoing.length === 0) return null;
  return ongoing.sort(
    (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  )[0];
}

export function ProfileHeaderCard({
  profile,
  fullName,
  email,
  mobile,
}: {
  profile: CoachProfile;
  fullName: string;
  email: string;
  mobile: string | null;
}) {
  const [open, setOpen] = useState(false);
  const currentJob = currentExperience(profile);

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

        <EditHeaderDialog profile={profile} open={open} onOpenChange={setOpen}>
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
              {profile.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="size-3.5" />
                  {profile.location}
                </span>
              )}
              {profile.location && <span aria-hidden>·</span>}
              <ContactInfoDialog
                email={email}
                mobile={mobile}
                location={profile.location}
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
                      index < Math.round(demoRatingSummary.average)
                        ? "size-3.5 fill-amber-400 text-amber-400"
                        : "size-3.5 text-muted-foreground/30"
                    }
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-foreground">
                {demoRatingSummary.average.toFixed(1)}
              </span>
              <span className="text-sm text-muted-foreground">
                ({demoRatingSummary.reviewCount} reviews)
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

function EditHeaderDialog({
  profile,
  open,
  onOpenChange,
  children,
}: {
  profile: CoachProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? "");
  const [coverImageUrl, setCoverImageUrl] = useState(profile.coverImageUrl ?? "");
  const [headline, setHeadline] = useState(profile.headline ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      updateProfileHeader({
        avatarUrl: avatarUrl || null,
        coverImageUrl: coverImageUrl || null,
        headline: headline || null,
      })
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
          <div className="space-y-2">
            <Label htmlFor="avatarUrl">Avatar image URL</Label>
            <Input
              id="avatarUrl"
              placeholder="https://…"
              value={avatarUrl}
              onChange={(event) => setAvatarUrl(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="coverImageUrl">Cover image URL</Label>
            <Input
              id="coverImageUrl"
              placeholder="https://…"
              value={coverImageUrl}
              onChange={(event) => setCoverImageUrl(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              placeholder="e.g. National-level Badminton Coach | 10+ years"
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
