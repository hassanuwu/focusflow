"use client";
import { Input } from "@/components/ui/input";
import { profileFields } from "@/lib/settings-fields";
import { saveProfile } from "@/server/settings";
import { Field } from "./Field";
import { SaveRow } from "./SaveRow";
import { TimezoneSelect } from "./TimezoneSelect";
import { useSettingsForm } from "./useSettingsForm";

export function ProfileForm({ saved, timezones }: { saved: { name: string; timezone: string }; timezones: string[] }) {
  const form = useSettingsForm({ schema: profileFields, saved, save: saveProfile });
  return (
    <form onSubmit={form.submit} noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name" error={form.errors.name}>
          {(control) => (
            <Input {...control} autoComplete="given-name" value={form.values.name} onChange={(event) => form.set("name", event.target.value)} className="h-10 md:h-9" />
          )}
        </Field>
        <Field label="Time zone" name="timezone" error={form.errors.timezone} hint="Decides when a new day starts.">
          {(control) => <TimezoneSelect {...control} timezones={timezones} value={form.values.timezone} onChange={(zone) => form.set("timezone", zone)} />}
        </Field>
      </div>
      <SaveRow {...form} />
    </form>
  );
}
