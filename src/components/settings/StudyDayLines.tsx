"use client";
import { studyDayFields } from "@/lib/settings-fields";
import { saveStudyDay } from "@/server/settings";
import { Line } from "./Line";
import { outOfFrost } from "./looks";
import { TextValue } from "./TextValue";
import { useAutosave } from "./useAutosave";

type Values = { dayStartMinute: string; dayEndMinute: string; dailyGoalMinutes: string };

const HINT = "Your study plan stays inside these hours.";

export function StudyDayLines({ saved }: { saved: Values }) {
  const { set, commit, field } = useAutosave({ schema: studyDayFields, saved, save: saveStudyDay });
  const time = (name: "dayStartMinute" | "dayEndMinute", label: string) => (
    <Line label={label} hint={HINT} {...field(name)}>
      {(control) => (
        <TextValue {...control} type="time" onText={(text) => set(name, text)} onDone={() => commit()} className="[&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-datetime-edit]:p-0" />
      )}
    </Line>
  );
  return (
    <section aria-label="Study day" className={`${outOfFrost} delay-150`}>
      {time("dayStartMinute", "Day starts")}
      {time("dayEndMinute", "Day ends")}
      <Line label="Daily focus goal" unit="minutes" {...field("dailyGoalMinutes")}>
        {(control) => <TextValue {...control} inputMode="numeric" onText={(text) => set("dailyGoalMinutes", text)} onDone={() => commit()} className="w-[4ch]" />}
      </Line>
    </section>
  );
}
