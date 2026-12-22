// Six colors that stay apart for color-blind readers, checked on both backgrounds.
// The values are the --subject-* variables in globals.css.
export const SUBJECT_COLORS = ["violet", "green", "copper", "blue", "rose", "olive"] as const;
export type SubjectColor = (typeof SUBJECT_COLORS)[number];

export function subjectColor(name: string | null | undefined): string {
  return name ? `var(--subject-${name})` : "var(--subject-none)";
}
