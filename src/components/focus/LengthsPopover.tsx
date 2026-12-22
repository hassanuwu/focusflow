"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { changeLengths, updateTimer } from "@/lib/timer";
import { saveLengths } from "@/server/focus";
import type { Lengths } from "./session";
import { setSound, useSound } from "./sound";

const FIELDS: { name: keyof Lengths; label: string; unit: string }[] = [
  { name: "focusMinutes", label: "Focus", unit: "min" },
  { name: "breakMinutes", label: "Break", unit: "min" },
  { name: "longBreakMinutes", label: "Long break", unit: "min" },
  { name: "longBreakEvery", label: "Long break after", unit: "sessions" },
];

export function LengthsPopover({ lengths }: { lengths: Lengths }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="-mr-3 h-10 rounded-lg px-3 text-sm text-muted-foreground tabular-nums outline-none transition-colors hover:bg-white/5 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Change lengths
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <LengthsForm lengths={lengths} onSaved={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function LengthsForm({ lengths, onSaved }: { lengths: Lengths; onSaved: () => void }) {
  const [saving, startSaving] = useTransition();
  const sound = useSound();

  const save = (form: FormData) =>
    startSaving(async () => {
      const next = Object.fromEntries(FIELDS.map(({ name }) => [name, Number(form.get(name))])) as Lengths;
      const result = await saveLengths(next);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      updateTimer((timer) => changeLengths(timer, next, Date.now()));
      onSaved();
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(new FormData(event.currentTarget));
      }}
      className="flex flex-col gap-2"
    >
      {FIELDS.map(({ name, label, unit }) => (
        <div key={name} className="grid grid-cols-[1fr_4.5rem_3.5rem] items-center gap-2">
          <Label htmlFor={name} className="font-normal">{label}</Label>
          <Input id={name} name={name} type="number" inputMode="numeric" min={1} required defaultValue={lengths[name]} className="h-10 tabular-nums" />
          <span className="text-muted-foreground">{unit}</span>
        </div>
      ))}
      <div className="mt-1 flex min-h-10 items-center justify-between border-t pt-3">
        <Label htmlFor="sound" className="font-normal">Soft sound at the end</Label>
        <Switch id="sound" checked={sound} onCheckedChange={setSound} />
      </div>
      <Button type="submit" className="mt-1 h-10" disabled={saving}>Save lengths</Button>
    </form>
  );
}
