import { formatDuration } from "@/lib/days";

// Shared by every Recharts chart, so they read as one set.
export const AXIS = { axisLine: false, tickLine: false, tick: { fill: "var(--muted-foreground)", fontSize: 12 } } as const;
export const GRID = { vertical: false, stroke: "var(--border)" } as const;
export const VALUE_LABEL = { fill: "var(--foreground)", fontSize: 12 } as const;
export const BAR_CURSOR = { fill: "var(--muted)", stroke: "none" } as const;
export const GROW = { animationDuration: 450, animationEasing: "ease-out" } as const;

/** Recharts breaks labels at spaces, so "1h 30m" needs one that holds. */
export const labelTime = (minutes: number) => formatDuration(minutes).replace(" ", "\u00a0");
export const axisTime = (minutes: number) => (minutes === 0 ? "0" : labelTime(minutes));

/** The dashed line for the daily goal, named in the free space on its right. */
export function goalLine(goalMinutes: number) {
  return {
    y: goalMinutes, stroke: "var(--muted-foreground)", strokeDasharray: "6 4", strokeWidth: 1.5,
    label: { value: "Goal", position: "right", fill: "var(--muted-foreground)", fontSize: 12 },
  } as const;
}
