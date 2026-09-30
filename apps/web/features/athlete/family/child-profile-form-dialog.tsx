"use client";

import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import {
  addChildProfile,
  updateAthleteProfile,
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
import { AddressFieldset, type AddressFields } from "@/features/athlete/address-fieldset";
import { GENDER_OPTIONS } from "@/features/athlete/gender-options";
import type { AthleteProfile } from "@/lib/api/types";

/** Add/edit dialog for a child profile — only reachable from FamilyManager, which itself only renders for parent accounts. */
export function ChildProfileFormDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: AthleteProfile | null;
}) {
  const [fullName, setFullName] = useState(editing?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(editing?.dateOfBirth?.slice(0, 10) ?? "");
  const [gender, setGender] = useState(editing?.gender ?? "");
  const [address, setAddress] = useState<AddressFields>({
    street: editing?.addressStreet,
    locality: editing?.addressLocality,
    city: editing?.addressCity,
    state: editing?.addressState,
    country: editing?.addressCountry,
    zipcode: editing?.addressZipcode,
  });
  const [communityVenueName, setCommunityVenueName] = useState(editing?.communityVenueName ?? "");
  const [emergencyContact, setEmergencyContact] = useState(editing?.emergencyContact ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(editing?.emergencyPhone ?? "");
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: AthleteProfileInput = {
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
      emergencyContact: emergencyContact.trim() || null,
      emergencyPhone: emergencyPhone.trim() || null,
    };

    void save(() =>
      editing
        ? updateAthleteProfile(editing.id, input)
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
          <div className="space-y-2">
            <Label htmlFor="child-name">Full name</Label>
            <Input
              id="child-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Child's full name"
              required
            />
          </div>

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

          <div className="space-y-2">
            <Label>Address</Label>
            <AddressFieldset idPrefix="child-address" value={address} onChange={setAddress} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="child-community-venue">Community/Venue name</Label>
            <Input
              id="child-community-venue"
              value={communityVenueName}
              onChange={(event) => setCommunityVenueName(event.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="child-emergency-contact">Emergency contact</Label>
              <Input
                id="child-emergency-contact"
                value={emergencyContact}
                onChange={(event) => setEmergencyContact(event.target.value)}
                placeholder="Optional"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="child-emergency-phone">Emergency phone</Label>
              <Input
                id="child-emergency-phone"
                type="tel"
                value={emergencyPhone}
                onChange={(event) => setEmergencyPhone(event.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>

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
