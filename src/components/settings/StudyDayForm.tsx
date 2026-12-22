"use client";
import { Input } from "@/components/ui/input";
import { studyDayFields } from "@/lib/settings-fields";
import { saveStudyDay } from "@/server/settings";
import { Field, NumberField } from "./Field";
import { SaveRow } from "./SaveRow";
import { useSettingsForm } from "./useSettingsForm";

type Values = { dayStartMinute: string; dayEndMinute: string; dailyGoalMinutes: string };

export function StudyDayForm({ saved }: { saved: Values }) {
  const form = useSettingsForm({ schema: studyDayFields, saved, save: saveStudyDay });
  const time = (name: "dayStartMinute" | "dayEndMinute", label: string) => (
    <Field label={label} name={name} error={form.errors[name]}>
      {(control) => (
        <Input {...control} type="time" value={form.values[name]} onChange={(event) => form.set(name, event.target.value)} className="h-10 w-32 tabular-nums md:h-9" />
      )}
    </Field>
  );
  return (
    <form onSubmit={form.submit} noValidate>
      <div className="grid grid-cols-2 gap-5">
        {time("dayStartMinute", "Day starts")}
        {time("dayEndMinute", "Day ends")}
        <NumberField label="Daily focus goal" name="dailyGoalMinutes" unit="minutes" value={form.values.dailyGoalMinutes} error={form.errors.dailyGoalMinutes} onChange={(value) => form.set("dailyGoalMinutes", value)} />
      </div>
      <SaveRow {...form} />
    </form>
  );
}
