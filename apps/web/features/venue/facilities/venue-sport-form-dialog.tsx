"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useSaveAction } from "@/hooks/use-save-action";
import { addSport, updateSport, type SportInput } from "@/lib/api/venue-profile";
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
import type { Sport, VenueSport } from "@/lib/api/types";

/** Add/edit dialog for a sport a venue offers — just the sport and its shared rent. Facilities (location, condition, hours, issues) are managed individually underneath. */
export function VenueSportFormDialog({
  open,
  onOpenChange,
  editing,
  sportOptions,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: VenueSport | null;
  sportOptions: Sport[];
  children?: ReactNode;
}) {
  const [sportId, setSportId] = useState(editing?.sportId ?? "");
  const [rentPerHour, setRentPerHour] = useState(
    editing?.rentPerHour != null ? String(editing.rentPerHour) : ""
  );
  const { saving, error, save } = useSaveAction(() => onOpenChange(false));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: SportInput = { sportId, rentPerHour: Number(rentPerHour) };

    void save(() => (editing ? updateSport(editing.id, input) : addSport(input)));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {children}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit sport" : "Add sport"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label>Sport</Label>
            <Select
              value={sportId}
              onValueChange={(value) => setSportId(value ?? "")}
              items={sportOptions.map((option) => ({ value: option.id, label: option.name }))}
            >
              <SelectTrigger className="h-11 w-full justify-between">
                <SelectValue placeholder="Select a sport" />
              </SelectTrigger>
              <SelectContent>
                {sportOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sport-rent">Rent per hour (₹)</Label>
            <Input
              id="sport-rent"
              type="number"
              min={0}
              value={rentPerHour}
              onChange={(event) => setRentPerHour(event.target.value)}
              required
            />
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
