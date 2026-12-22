"use client";
import { startTransition, useState, useTransition } from "react";
import { toast } from "sonner";
import type { z } from "zod";
import type { ActionResult } from "@/server/action";

type Values = Record<string, string>;

/** One settings form: what is typed, what is wrong with it, and saving it. */
export function useSettingsForm<V extends Values>({
  schema, saved, save,
}: {
  schema: z.ZodType<unknown, V>;
  saved: V;
  save: (values: V) => Promise<ActionResult>;
}) {
  // Only what was typed is kept here, so untouched fields always show what is saved.
  const [edits, setEdits] = useState<Partial<V>>({});
  const values: V = { ...saved, ...edits };
  const [errors, setErrors] = useState<Partial<Record<keyof V, string>>>({});
  const [justSaved, setJustSaved] = useState(false);
  const [saving, startSaving] = useTransition();
  const changed = Object.keys(saved).some((key) => values[key] !== saved[key]);

  const set = (key: keyof V, value: string) => {
    setEdits((now) => ({ ...now, [key]: value }));
    setErrors((now) => ({ ...now, [key]: undefined }));
    setJustSaved(false);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const checked = schema.safeParse(values);
    if (!checked.success) {
      const found: Partial<Record<keyof V, string>> = {};
      for (const issue of checked.error.issues) found[issue.path[0] as keyof V] ??= issue.message;
      setErrors(found);
      const first = Object.keys(saved).find((key) => found[key]);
      if (first) (form.elements.namedItem(first) as HTMLElement).focus();
      return;
    }
    startSaving(async () => {
      const result = await save(values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      // Together with the refreshed page. What was typed during the save stays.
      startTransition(() => {
        setEdits((now) => Object.fromEntries(Object.entries(now).filter(([key, value]) => value !== values[key])) as Partial<V>);
        setJustSaved(true);
      });
    });
  };

  return { values, errors, set, submit, changed, saving, justSaved };
}
