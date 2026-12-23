"use client";
import { useId } from "react";
import { cn } from "@/lib/utils";

type Control = { id: string; name: string; value: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

export const lineText = "text-xl leading-tight font-light tracking-[-0.02em] md:text-[2rem] md:font-extralight md:tracking-[-0.03em]";
export const valueText =
  "min-w-0 rounded-none border-b border-transparent bg-transparent py-1.5 text-right text-foreground outline-none transition-colors hover:border-foreground/30 focus-visible:border-foreground aria-invalid:border-destructive";

/** One setting: its name, and its value on the same line. What is wrong, or worth knowing, opens under it. */
export function Line({
  label, name, value, error, saved, hint, unit, children,
}: {
  label: string;
  name: string;
  value: string;
  error?: string;
  saved: boolean;
  hint?: string;
  unit?: string;
  children: (control: Control) => React.ReactNode;
}) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div data-line className="group/line">
      <div className={cn("flex min-h-13 items-baseline md:min-h-16", lineText)}>
        <label htmlFor={id} className="shrink-0 py-1.5 pr-3 text-muted-foreground transition-colors duration-300 group-focus-within/line:text-foreground group-hover/line:text-foreground">
          {label}
        </label>
        <span role="status" className="text-sm font-normal tracking-normal text-muted-foreground">
          {saved && <span className="animate-out fade-out-0 fill-mode-forwards delay-1600 duration-700 motion-reduce:animate-none">Saved</span>}
        </span>
        <span className="ml-auto flex min-w-0 items-baseline gap-[0.3em]">
          {children({ id, name, value, "aria-invalid": Boolean(error), "aria-describedby": message ? `${id}-message` : undefined })}
          {unit}
        </span>
      </div>
      {message && (
        <div className={cn("grid transition-[grid-template-rows] duration-300 motion-reduce:transition-none", error ? "grid-rows-[1fr]" : "grid-rows-[0fr] group-focus-within/line:grid-rows-[1fr]")}>
          <p id={`${id}-message`} role={error ? "alert" : undefined} className={cn("overflow-hidden text-right text-sm", error ? "text-destructive" : "text-muted-foreground")}>
            <span className="block pb-3">{message}</span>
          </p>
        </div>
      )}
    </div>
  );
}
