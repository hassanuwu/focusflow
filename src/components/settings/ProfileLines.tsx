"use client";
import { profileFields } from "@/lib/settings-fields";
import { saveProfile } from "@/server/settings";
import { Line } from "./Line";
import { outOfFrost } from "./looks";
import { TextValue } from "./TextValue";
import { TimezoneSelect } from "./TimezoneSelect";
import { useAutosave } from "./useAutosave";

export function ProfileLines({ saved, timezones }: { saved: { name: string; timezone: string }; timezones: string[] }) {
  const { edits, set, commit, field } = useAutosave({ schema: profileFields, saved, save: saveProfile });
  return (
    <section aria-label="Profile" className={outOfFrost}>
      <Line label="Name" {...field("name")}>
        {(control) => <TextValue {...control} autoComplete="given-name" placeholder="No name" onText={(text) => set("name", text)} onDone={() => commit()} className="field-sizing-content max-w-full placeholder:text-muted-foreground" />}
      </Line>
      <Line label="Time zone" hint="Decides when a new day starts." {...field("timezone")}>
        {(control) => (
          <TimezoneSelect
            {...control}
            timezones={timezones}
            onChange={(timezone) => {
              set("timezone", timezone);
              commit({ ...edits, timezone });
            }}
          />
        )}
      </Line>
    </section>
  );
}
