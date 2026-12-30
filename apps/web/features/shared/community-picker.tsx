"use client";

import { useMemo } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxIcon,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { Community, Neighborhood } from "@/lib/api/types";

interface Option {
  value: string;
  label: string;
}

/** Picks a community from the catalog by id. The neighborhood is shown because two communities can share a name. */
export function CommunityPicker({
  id,
  value,
  onChange,
  communities,
  neighborhoods,
  emptyMessage = "Not in our list.",
}: {
  id: string;
  /** Selected community id, or "" for none. */
  value: string;
  onChange: (communityId: string) => void;
  communities: Community[];
  neighborhoods: Neighborhood[];
  emptyMessage?: string;
}) {
  const options = useMemo(() => {
    const names = new Map(neighborhoods.map((n) => [n.id, n.name]));
    return communities.map((community) => ({
      value: community.id,
      label: `${community.name} — ${names.get(community.neighborhoodId) ?? ""}`,
    }));
  }, [communities, neighborhoods]);
  const selected = options.find((option) => option.value === value) ?? null;

  return (
    <Combobox
      items={options}
      value={selected}
      onValueChange={(option: Option | null) => onChange(option?.value ?? "")}
      autoHighlight
    >
      <ComboboxInputGroup>
        <ComboboxInput id={id} placeholder="Start typing to search" />
        <ComboboxIcon />
      </ComboboxInputGroup>
      <ComboboxContent>
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {(option: Option) => (
            <ComboboxItem key={option.value} value={option}>
              {option.label}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
