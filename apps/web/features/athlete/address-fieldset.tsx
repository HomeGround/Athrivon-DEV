"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface AddressFields {
  street?: string | null;
  locality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipcode?: string | null;
}

export function AddressFieldset({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: AddressFields;
  onChange: (next: AddressFields) => void;
}) {
  function set<K extends keyof AddressFields>(key: K, fieldValue: string) {
    onChange({ ...value, [key]: fieldValue });
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-street`}>Street / Building</Label>
        <Input
          id={`${idPrefix}-street`}
          placeholder="Building/plot no., street"
          value={value.street ?? ""}
          onChange={(event) => set("street", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-locality`}>Locality</Label>
        <Input
          id={`${idPrefix}-locality`}
          placeholder="Neighbourhood / area"
          value={value.locality ?? ""}
          onChange={(event) => set("locality", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-city`}>City</Label>
        <Input
          id={`${idPrefix}-city`}
          placeholder="City"
          value={value.city ?? ""}
          onChange={(event) => set("city", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-state`}>State</Label>
        <Input
          id={`${idPrefix}-state`}
          placeholder="State"
          value={value.state ?? ""}
          onChange={(event) => set("state", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-zipcode`}>Zipcode</Label>
        <Input
          id={`${idPrefix}-zipcode`}
          placeholder="PIN / ZIP code"
          value={value.zipcode ?? ""}
          onChange={(event) => set("zipcode", event.target.value)}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-country`}>Country</Label>
        <Input
          id={`${idPrefix}-country`}
          placeholder="Country"
          value={value.country ?? ""}
          onChange={(event) => set("country", event.target.value)}
        />
      </div>
    </div>
  );
}
