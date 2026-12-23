"use client";
import { timerFields } from "@/lib/settings-fields";
import { saveTimer } from "@/server/settings";
import { Line } from "./Line";
import { outOfFrost } from "./looks";
import { TextValue } from "./TextValue";
import { useAutosave } from "./useAutosave";

type Values = { focusMinutes: string; breakMinutes: string; longBreakMinutes: string; longBreakEvery: string };

const LINES: { name: keyof Values; label: string; unit: string }[] = [
  { name: "focusMinutes", label: "Focus", unit: "minutes" },
  { name: "breakMinutes", label: "Break", unit: "minutes" },
  { name: "longBreakMinutes", label: "Long break", unit: "minutes" },
  { name: "longBreakEvery", label: "Long break after", unit: "rounds" },
];

export function TimerLines({ saved }: { saved: Values }) {
  const { set, commit, field } = useAutosave({ schema: timerFields, saved, save: saveTimer });
  return (
    <section aria-label="Focus timer" className={`${outOfFrost} delay-300`}>
      {LINES.map(({ name, label, unit }) => (
        <Line key={name} label={label} unit={unit} {...field(name)}>
          {(control) => <TextValue {...control} inputMode="numeric" onText={(text) => set(name, text)} onDone={() => commit()} className="w-[3ch]" />}
        </Line>
      ))}
    </section>
  );
}
