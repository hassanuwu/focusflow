import {
  CalendarDays, ChartNoAxesColumn, ListTodo, NotebookPen, Repeat2, Settings, Shapes, Sun, Timer, type LucideIcon,
} from "lucide-react";

export type NavLink = { href: string; label: string; icon: LucideIcon };

export const MAIN_LINKS: NavLink[] = [
  { href: "/dashboard", label: "Today", icon: Sun },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/planner", label: "Planner", icon: CalendarDays },
];

export const MORE_LINKS: NavLink[] = [
  { href: "/subjects", label: "Subjects", icon: Shapes },
  { href: "/habits", label: "Habits", icon: Repeat2 },
  { href: "/notes", label: "Notes", icon: NotebookPen },
  { href: "/analytics", label: "Analytics", icon: ChartNoAxesColumn },
  { href: "/settings", label: "Settings", icon: Settings },
];
