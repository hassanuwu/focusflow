"use client";
import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Control = { id: string; name: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

/** Label, control, and under it a hint or what is wrong. */
export function Field({
  label, name, error, hint, children,
}: {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  children: (control: Control) => React.ReactNode;
}) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div>
      <Label htmlFor={id} className="mb-2">
        {label}
      </Label>
      {children({ id, name, "aria-invalid": Boolean(error), "aria-describedby": message ? `${id}-message` : undefined })}
      {message && (
        <p id={`${id}-message`} role={error ? "alert" : undefined} className={cn("mt-1.5 text-sm", error ? "text-destructive" : "text-muted-foreground")}>
          {message}
        </p>
      )}
    </div>
  );
}

/** A number with its unit next to it. */
export function NumberField({
  label, name, unit, value, error, hint, onChange,
}: {
  label: string;
  name: string;
  unit: string;
  value: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label} name={name} error={error} hint={hint}>
      {(control) => (
        <span className="flex items-center gap-2.5 text-sm text-muted-foreground">
          <Input {...control} inputMode="numeric" autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} className="h-10 w-20 text-foreground tabular-nums md:h-9" />
          {unit}
        </span>
      )}
    </Field>
  );
}
