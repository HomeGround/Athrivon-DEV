"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import { AddressFieldset, type AddressFields } from "@/features/athlete/address-fieldset";
import { GENDER_OPTIONS } from "@/features/athlete/gender-options";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateAthleteProfile } from "@/lib/api/athlete-profile";
import type { AthleteProfile } from "@/lib/api/types";

/** Top-level page content for /dashboard/profile when signed in as an athlete — the account holder's own profile, plus a link into My Family for parent accounts. */
export function AthleteProfileCard({
  profile,
  email,
  mobile,
  isParent,
  childCount,
}: {
  profile: AthleteProfile;
  email: string;
  mobile: string | null;
  isParent: boolean;
  childCount: number;
}) {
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
  const { saving, error, save } = useSaveAction();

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
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          <AvatarImage src={profile.avatarUrl ?? undefined} alt={profile.fullName} />
          <AvatarFallback>{profile.fullName.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{profile.fullName}</h1>
          <p className="text-sm text-muted-foreground">{email}</p>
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

      <SectionCard title="Your details">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="athlete-name">Full name</Label>
            <Input
              id="athlete-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="athlete-mobile">Mobile</Label>
              <Input id="athlete-mobile" value={mobile ?? ""} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="athlete-dob">Date of birth</Label>
              <Input
                id="athlete-dob"
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
              />
            </div>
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

          <div className="space-y-2">
            <Label>Address</Label>
            <AddressFieldset idPrefix="athlete-address" value={address} onChange={setAddress} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="athlete-community-venue">Community/Venue name</Label>
            <Input
              id="athlete-community-venue"
              value={communityVenueName}
              onChange={(event) => setCommunityVenueName(event.target.value)}
              placeholder="Optional"
            />
          </div>

          {error && <p className="text-xs font-medium text-destructive">{error}</p>}

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </form>
      </SectionCard>
    </div>
  );
}
