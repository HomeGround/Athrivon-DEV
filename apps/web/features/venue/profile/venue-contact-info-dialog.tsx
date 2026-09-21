"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { updateAddress, type AddressInput } from "@/lib/api/venue-profile";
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

export interface AddressFields {
  street?: string | null;
  locality?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipcode?: string | null;
}

function AddressFieldset({
  value,
  onChange,
}: {
  value: AddressFields;
  onChange: (next: AddressFields) => void;
}) {
  function set<K extends keyof AddressFields>(key: K, fieldValue: string) {
    onChange({ ...value, [key]: fieldValue });
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="address-street">Street / Building</Label>
        <Input
          id="address-street"
          placeholder="Building/plot no., street"
          value={value.street ?? ""}
          onChange={(event) => set("street", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="address-locality">Locality</Label>
        <Input
          id="address-locality"
          placeholder="Neighbourhood / area"
          value={value.locality ?? ""}
          onChange={(event) => set("locality", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="address-city">City</Label>
        <Input
          id="address-city"
          placeholder="City"
          value={value.city ?? ""}
          onChange={(event) => set("city", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="address-state">State</Label>
        <Input
          id="address-state"
          placeholder="State"
          value={value.state ?? ""}
          onChange={(event) => set("state", event.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="address-zipcode">Zipcode</Label>
        <Input
          id="address-zipcode"
          placeholder="PIN / ZIP code"
          value={value.zipcode ?? ""}
          onChange={(event) => set("zipcode", event.target.value)}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="address-country">Country</Label>
        <Input
          id="address-country"
          placeholder="Country"
          value={value.country ?? ""}
          onChange={(event) => set("country", event.target.value)}
        />
      </div>
    </div>
  );
}

export function VenueContactInfoDialog({
  email,
  mobile,
  address,
}: {
  email: string;
  mobile: string | null;
  address: AddressFields;
}) {
  const [open, setOpen] = useState(false);
  const [mobileValue, setMobileValue] = useState(mobile ?? "");
  const [addressValue, setAddressValue] = useState<AddressFields>(address);
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input: AddressInput = {
      addressStreet: addressValue.street || null,
      addressLocality: addressValue.locality || null,
      addressCity: addressValue.city || null,
      addressState: addressValue.state || null,
      addressCountry: addressValue.country || null,
      addressZipcode: addressValue.zipcode || null,
    };
    void save(() => Promise.all([updateMobile(mobileValue || null), updateAddress(input)]));
  }

  return (
    <Dialog
      key={open ? "open" : "closed"}
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setMobileValue(mobile ?? "");
          setAddressValue(address);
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
            <Label>Address</Label>
            <AddressFieldset value={addressValue} onChange={setAddressValue} />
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
