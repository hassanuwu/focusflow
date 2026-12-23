export type NavLink = { href: string; label: string };

/** Always in the bar at the bottom. */
export const BAR_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Today" },
  { href: "/tasks", label: "Tasks" },
  { href: "/focus", label: "Focus" },
  { href: "/planner", label: "Planner" },
];

/** In the bar on wide screens, behind More on phones. */
export const WIDE_LINKS: NavLink[] = [
  { href: "/habits", label: "Habits" },
  { href: "/notes", label: "Notes" },
  { href: "/analytics", label: "Analytics" },
];

/** Behind the name in the corner, and behind More on phones. */
export const CORNER_LINKS: NavLink[] = [
  { href: "/subjects", label: "Subjects" },
  { href: "/settings", label: "Settings" },
];
