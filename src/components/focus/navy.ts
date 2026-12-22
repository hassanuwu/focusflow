import type { CSSProperties } from "react";

/** The timer surfaces are navy in light mode too, so they always use the colors made for dark backgrounds. */
export const ON_NAVY = {
  colorScheme: "dark",
  "--foreground": "var(--navy-foreground)",
  "--muted-foreground": "var(--navy-muted)",
  "--primary": "#b5a9fb",
  "--primary-foreground": "#14102e",
  "--lavender": "#b5a9fb",
  "--mint": "#7fdcb8",
  "--input": "#343d63",
  "--ring": "#b5a9fb",
} as CSSProperties;
