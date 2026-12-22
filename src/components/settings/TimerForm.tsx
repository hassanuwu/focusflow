"use client";
import { timerFields } from "@/lib/settings-fields";
import { saveTimer } from "@/server/settings";
import { NumberField } from "./Field";
import { SaveRow } from "./SaveRow";
import { useSettingsForm } from "./useSettingsForm";

type Values = { focusMinutes: string; breakMinutes: string; longBreakMinutes: string; longBreakEvery: string };

const fields: { name: keyof Values; label: string; unit: string }[] = [
  { name: "focusMinutes", label: "Focus", unit: "minutes" },
  { name: "breakMinutes", label: "Break", unit: "minutes" },
  { name: "longBreakMinutes", label: "Long break", unit: "minutes" },
  { name: "longBreakEvery", label: "Long break after", unit: "rounds" },
];

export function TimerForm({ saved }: { saved: Values }) {
  const form = useSettingsForm({ schema: timerFields, saved, save: saveTimer });
  return (
    <form onSubmit={form.submit} noValidate>
      <div className="grid grid-cols-2 gap-5">
        {fields.map(({ name, label, unit }) => (
          <NumberField key={name} name={name} label={label} unit={unit} value={form.values[name]} error={form.errors[name]} onChange={(value) => form.set(name, value)} />
        ))}
      </div>
      <SaveRow {...form} />
    </form>
  );
}
