"use client";

import { useMemo, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type TenantPickerOption = {
  tinNumber: string;
  hotelDisplayName: string;
  /** The tenant (owner group) this branch belongs to; branches are grouped under it. */
  group?: string;
};

/** Options grouped by their tenant, keeping the order they came in. */
export function groupOptions(options: TenantPickerOption[]) {
  const groups = new Map<string, TenantPickerOption[]>();
  for (const o of options) {
    const key = o.group ?? "";
    groups.set(key, [...(groups.get(key) ?? []), o]);
  }
  return [...groups.entries()];
}

type Props = {
  options: TenantPickerOption[];
  value: string;
  onValueChange: (tin: string) => void;
  disabled?: boolean;
  loading?: boolean;
  id?: string;
};

export function ApexTenantPropertyPicker({
  options,
  value,
  onValueChange,
  disabled,
  loading,
  id,
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = useMemo(
    () => options.find((o) => o.tinNumber === value),
    [options, value],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || loading}
          className="h-11 w-full cursor-pointer justify-between font-normal shadow-sm"
        >
          {loading
            ? "Loading branches…"
            : selected
              ? `${selected.hotelDisplayName} (${selected.tinNumber})`
              : "Select a gym or branch…"}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <Command>
          <CommandInput placeholder="Search name or TIN…" />
          <CommandList>
            <CommandEmpty>No gym or branch found.</CommandEmpty>
            {groupOptions(options).map(([group, items]) => (
              <CommandGroup key={group || "all"} heading={group || undefined}>
                {items.map((o) => (
                  <CommandItem
                    key={o.tinNumber}
                    value={`${o.hotelDisplayName} ${o.tinNumber} ${group}`}
                    onSelect={() => {
                      onValueChange(o.tinNumber);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === o.tinNumber ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">{o.hotelDisplayName}</span>
                    <span className="ml-2 shrink-0 font-mono text-xs text-muted-foreground">{o.tinNumber}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
