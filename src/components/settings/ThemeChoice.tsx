"use client";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import type { Theme } from "@/lib/settings-fields";
import { saveTheme } from "@/server/settings";

const choices: { value: Theme; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function ThemeChoice({ theme }: { theme: Theme }) {
  const [chosen, choose] = useOptimistic(theme);
  const [, startSaving] = useTransition();
  return (
    <fieldset>
      <legend className="sr-only">Theme</legend>
      <div className="inline-flex rounded-lg bg-muted p-1">
        {choices.map(({ value, label }) => (
          <label
            key={value}
            className="flex h-9 cursor-pointer items-center rounded-md px-4 text-sm text-muted-foreground transition-colors has-checked:bg-card has-checked:font-medium has-checked:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 md:h-8 dark:has-checked:bg-input"
          >
            <input
              type="radio"
              name="theme"
              value={value}
              checked={chosen === value}
              className="sr-only"
              onChange={() =>
                startSaving(async () => {
                  choose(value);
                  const result = await saveTheme({ theme: value });
                  if (!result.ok) toast.error(result.error);
                })
              }
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
