"use client";
import { startTransition, useState, useTransition } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import { keepValid } from "@/lib/settings-fields";
import type { ActionResult } from "@/server/action";

/** A few settings that belong together: what is typed, what is wrong with it, and saving the rest by itself. */
export function useAutosave<V extends Record<string, string>>({
  schema, saved, save,
}: {
  schema: z.ZodType<unknown, V>;
  saved: V;
  save: (values: V) => Promise<ActionResult>;
}) {
  // Only what was typed is kept here, so untouched fields always show what is saved.
  const [edits, setEdits] = useState<Partial<V>>({});
  const [errors, setErrors] = useState<Partial<Record<keyof V, string>>>({});
  const [justSaved, setJustSaved] = useState<(keyof V)[]>([]);
  const [, startSaving] = useTransition();
  const values: V = { ...saved, ...edits };

  const set = (key: keyof V, value: string) => {
    setEdits((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined }));
    setJustSaved([]);
  };

  const commit = (latest: Partial<V> = edits) => {
    const checked = keepValid(schema, saved, latest);
    setErrors(checked.errors);
    const changed = Object.keys(saved).filter((key) => checked.values[key] !== saved[key]);
    if (changed.length === 0) return;
    startSaving(async () => {
      // A lost connection rejects. What was typed stays in the field.
      const result = await save(checked.values).catch(() => ({ ok: false as const, error: "Not saved. Check your connection and change it again" }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // Together with the refreshed page. What was typed during the save stays.
      startTransition(() => {
        setEdits((now) => Object.fromEntries(Object.entries(now).filter(([key, value]) => value !== checked.values[key])) as Partial<V>);
        setJustSaved(changed);
      });
    });
  };

  /** What every field of the group needs to know. */
  const field = <K extends keyof V & string>(name: K) => ({ name, value: values[name], error: errors[name], saved: justSaved.includes(name) });

  return { edits, set, commit, field };
}
