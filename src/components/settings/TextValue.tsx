"use client";
import { cn } from "@/lib/utils";
import { valueText } from "./Line";

/** Looks like text, works like a field. Leaving it or pressing Enter saves it. */
export function TextValue({ className, onText, onDone, ...input }: Omit<React.ComponentProps<"input">, "onChange" | "onBlur"> & {
  onText: (text: string) => void;
  onDone: () => void;
}) {
  return (
    <input
      autoComplete="off"
      {...input}
      onChange={(event) => onText(event.target.value)}
      onBlur={onDone}
      onKeyDown={(event) => event.key === "Enter" && onDone()}
      className={cn(valueText, "tabular-nums", className)}
    />
  );
}
