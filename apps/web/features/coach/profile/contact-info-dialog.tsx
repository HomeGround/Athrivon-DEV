"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateAddresses, updateProfileHeader, type AddressFields } from "@/lib/api/coach-profile";
import { updateMobile } from "@/lib/api/users";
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
import type { City } from "@/lib/api/types";

function AddressFieldset({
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
        <Label htmlFor={`${idPrefix}-street`}>Street / House no.</Label>
        <Input
          id={`${idPrefix}-street`}
          placeholder="House/flat no., street"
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

export function ContactInfoDialog({
  email,
  mobile,
  cityId,
  cityOptions,
  primaryAddress,
  temporaryAddress,
}: {
  email: string;
  mobile: string | null;
  cityId: string | null;
  /** The platform's active city catalog, for the city picker. */
  cityOptions: City[];
  primaryAddress: AddressFields;
  temporaryAddress: AddressFields;
}) {
  const [open, setOpen] = useState(false);
  const [mobileValue, setMobileValue] = useState(mobile ?? "");
  const [cityIdValue, setCityIdValue] = useState(cityId ?? "");
  const [primary, setPrimary] = useState<AddressFields>(primaryAddress);
  const [temporary, setTemporary] = useState<AddressFields>(temporaryAddress);
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(() =>
      Promise.all([
        updateMobile(mobileValue || null),
        updateProfileHeader({ cityId: cityIdValue || null }),
        updateAddresses({
          primaryAddressStreet: primary.street || null,
          primaryAddressLocality: primary.locality || null,
          primaryAddressCity: primary.city || null,
          primaryAddressState: primary.state || null,
          primaryAddressCountry: primary.country || null,
          primaryAddressZipcode: primary.zipcode || null,
          temporaryAddressStreet: temporary.street || null,
          temporaryAddressLocality: temporary.locality || null,
          temporaryAddressCity: temporary.city || null,
          temporaryAddressState: temporary.state || null,
          temporaryAddressCountry: temporary.country || null,
          temporaryAddressZipcode: temporary.zipcode || null,
        }),
      ])
    );
  }

  return (
    <Dialog
      key={open ? "open" : "closed"}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setMobileValue(mobile ?? "");
          setCityIdValue(cityId ?? "");
          setPrimary(primaryAddress);
          setTemporary(temporaryAddress);
        }
      }}
    >
      <DialogTrigger
        render={<button type="button" className="font-semibold text-primary hover:underline" />}
      >
        Contact info
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Contact info</DialogTitle>
        </DialogHeader>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label>Email</Label>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="size-4" />
              {email}
            </p>
            <p className="text-xs text-muted-foreground">
              Tied to your login — contact support to change it.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="mobile">Mobile</Label>
            <Input
              id="mobile"
              type="tel"
              placeholder="+91 98765 43210"
              value={mobileValue}
              onChange={(event) => setMobileValue(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>City</Label>
            <Select value={cityIdValue} onValueChange={(value) => setCityIdValue(value ?? "")}>
              <SelectTrigger className="h-11 w-full justify-between">
                <SelectValue placeholder="Select a city" />
              </SelectTrigger>
              <SelectContent>
                {cityOptions.map((city) => (
                  <SelectItem key={city.id} value={city.id}>
                    {city.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Primary work address</Label>
            <AddressFieldset idPrefix="primary" value={primary} onChange={setPrimary} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Temporary work address</Label>
              <button
                type="button"
                className="text-xs font-medium text-primary hover:underline"
                onClick={() => setTemporary(primary)}
              >
                Same as primary
              </button>
            </div>
            <AddressFieldset idPrefix="temporary" value={temporary} onChange={setTemporary} />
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
