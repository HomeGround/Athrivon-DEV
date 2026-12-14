"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LogFilterValues } from "./use-log-feed";

export type FilterField = {
  name: string;
  label: string;
  kind: "text" | "date" | "select";
  placeholder?: string;
  options?: string[];
};

const ANY = "__any";

/** Draft-then-apply filter bar: values only take effect on "Apply". */
export function LogFilters({
  fields,
  applied,
  onApply,
}: {
  fields: FilterField[];
  applied: LogFilterValues;
  onApply: (values: LogFilterValues) => void;
}) {
  const [draft, setDraft] = useState<LogFilterValues>(applied);

  function set(name: string, value: string) {
    setDraft((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply(draft);
  }

  function handleReset() {
    setDraft({});
    onApply({});
  }

  return (
    <form onSubmit={handleSubmit} className="mb-4 space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => {
          const id = `log-filter-${field.name}`;
          const value = draft[field.name] ?? "";

          return (
            <div key={field.name} className="space-y-1.5">
              <Label htmlFor={id} className="text-xs text-muted-foreground">
                {field.label}
              </Label>
              {field.kind === "select" ? (
                <Select
                  value={value || ANY}
                  onValueChange={(next) => set(field.name, !next || next === ANY ? "" : next)}
                  items={[
                    { value: ANY, label: "Any" },
                    ...(field.options ?? []).map((option) => ({ value: option, label: option })),
                  ]}
                >
                  <SelectTrigger id={id} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ANY}>Any</SelectItem>
                    {field.options?.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id={id}
                  type={field.kind === "date" ? "date" : "text"}
                  placeholder={field.placeholder}
                  value={value}
                  onChange={(event) => set(field.name, event.target.value)}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm">
          Apply filters
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
          Reset
        </Button>
      </div>
    </form>
  );
}
