"use client";

import { ChevronDown, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import {
  updateAddress,
  updateCity,
  updateServiceableAreas,
  type AddressFields,
} from "@/lib/api/coach-profile";
import { updateMobile } from "@/lib/api/users";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { City, Neighborhood } from "@/lib/api/types";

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

// Must match MAX_SERVICEABLE_AREAS in apps/api's coach-profile.dto.ts — the
// API enforces this too, this is just so the picker can't offer a selection
// the save would reject.
const MAX_SERVICEABLE_AREAS = 2;

function ServiceableAreasField({
  options,
  selectedIds,
  onChange,
}: {
  options: Neighborhood[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
}) {
  const limitReached = selectedIds.length >= MAX_SERVICEABLE_AREAS;

  function toggle(id: string) {
    const isSelected = selectedIds.includes(id);
    if (!isSelected && limitReached) return;
    onChange(
      isSelected
        ? selectedIds.filter((existing) => existing !== id)
        : [...selectedIds, id]
    );
  }

  const selectedNames = options
    .filter((option) => selectedIds.includes(option.id))
    .map((option) => option.name);

  return (
    <div className="space-y-2">
      <Label>Serviceable areas</Label>
      {options.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Select a coaching city above to pick serviceable areas.
        </p>
      ) : (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="flex h-11 w-full items-center justify-between rounded-lg border border-input bg-transparent px-3 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                />
              }
            >
              <span className={cn("truncate text-left", selectedNames.length === 0 && "text-muted-foreground")}>
                {selectedNames.length > 0 ? selectedNames.join(", ") : "Select neighborhoods"}
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-64 w-(--anchor-width) overflow-y-auto">
              {options.map((option) => {
                const checked = selectedIds.includes(option.id);
                return (
                  <DropdownMenuCheckboxItem
                    key={option.id}
                    checked={checked}
                    disabled={!checked && limitReached}
                    onCheckedChange={() => toggle(option.id)}
                  >
                    {option.name}
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
          <p className="text-xs text-muted-foreground">
            Select up to {MAX_SERVICEABLE_AREAS} neighborhoods you provide coaching in.
          </p>
        </>
      )}
      {selectedNames.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedNames.map((name) => (
            <Badge key={name} variant="secondary">
              {name}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export function ContactInfoDialog({
  email,
  mobile,
  address,
  cityId,
  cityOptions,
  neighborhoodOptions,
  serviceableAreaIds,
}: {
  email: string;
  mobile: string | null;
  address: AddressFields;
  /** The coach's own catalog city — scopes which neighborhoods can be picked as serviceable areas. */
  cityId: string | null;
  /** The platform's active city catalog, for the coaching-city picker. */
  cityOptions: City[];
  /** The platform's active neighborhood catalog, filtered client-side to the selected city. */
  neighborhoodOptions: Neighborhood[];
  serviceableAreaIds: string[];
}) {
  const [open, setOpen] = useState(false);
  const [mobileValue, setMobileValue] = useState(mobile ?? "");
  const [addressValue, setAddressValue] = useState<AddressFields>(address);
  const [cityIdValue, setCityIdValue] = useState(cityId ?? "");
  const [areaIds, setAreaIds] = useState<string[]>(serviceableAreaIds);
  const { saving, error, save } = useSaveAction(() => setOpen(false));

  const scopedNeighborhoods = cityIdValue
    ? neighborhoodOptions.filter((option) => option.cityId === cityIdValue)
    : [];

  // Changing the coaching city invalidates any areas picked for the old
  // one — clear them (or restore them if the coach switches back within
  // the same edit) rather than let the save silently resubmit a stale set.
  function handleCityChange(value: string) {
    setCityIdValue(value);
    setAreaIds(value === (cityId ?? "") ? serviceableAreaIds : []);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save(async () => {
      await Promise.all([
        updateMobile(mobileValue || null),
        updateAddress({
          addressStreet: addressValue.street || null,
          addressLocality: addressValue.locality || null,
          addressCity: addressValue.city || null,
          addressState: addressValue.state || null,
          addressCountry: addressValue.country || null,
          addressZipcode: addressValue.zipcode || null,
        }),
        updateCity(cityIdValue || null),
      ]);
      // Runs after updateCity settles — updateCity clears serviceable areas
      // as a safety net whenever cityId is sent, so this write (the actual
      // desired final set) must land after that clear, not race it.
      await updateServiceableAreas(areaIds);
    });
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
          setCityIdValue(cityId ?? "");
          setAreaIds(serviceableAreaIds);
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
            <Label>Coaching city</Label>
            <Select
              value={cityIdValue}
              onValueChange={(value) => handleCityChange(value ?? "")}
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
            <p className="text-xs text-muted-foreground">
              The city you&apos;re listed under in the directory — also determines which
              neighborhoods you can pick as serviceable areas below.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Permanent residential address</Label>
            <AddressFieldset idPrefix="address" value={addressValue} onChange={setAddressValue} />
          </div>

          <ServiceableAreasField
            options={scopedNeighborhoods}
            selectedIds={areaIds}
            onChange={setAreaIds}
          />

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
