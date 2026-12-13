"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type ComboOption = { value: string; label: string };

/** Searchable single-select filter (popover + command list), styled for the Apex toolbar. */
export function ApexFilterCombobox({
  label,
  value,
  onChange,
  options,
  placeholder = "Search…",
  className,
  matchWidth = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: ComboOption[];
  placeholder?: string;
  className?: string;
  /** Make the list as wide as the trigger (for full-width fields in forms). */
  matchWidth?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("h-11 min-w-44 justify-between gap-2 rounded-xl px-3.5", className)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <span className="truncate text-sm">{current?.label ?? "All"}</span>
          </span>
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align={matchWidth ? "start" : "end"} className={cn("p-0", matchWidth ? "w-(--radix-popover-trigger-width)" : "w-60")}>
        <Command>
          <CommandInput placeholder={placeholder} />
          <CommandList>
            <CommandEmpty>No match.</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={o.label}
                  onSelect={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("h-4 w-4", o.value === value ? "opacity-100 text-primary" : "opacity-0")} />
                  {o.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
