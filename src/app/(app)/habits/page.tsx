import type { Metadata } from "next";
import { HabitsView } from "@/components/habits/HabitsView";
import { db } from "@/server/db";
import { getToday } from "@/server/user";

export const metadata: Metadata = { title: "Habits" };

export default async function Page() {
  const { user, day } = await getToday();
  const habits = await db.habit.findMany({
    where: { userId: user.id },
    select: { id: true, name: true, weekdays: true, createdOn: true, checks: { select: { day: true } } },
    orderBy: [{ createdAt: "asc" }, { name: "asc" }],
  });
  return <HabitsView today={day} habits={habits.map((habit) => ({ ...habit, checks: habit.checks.map((check) => check.day) }))} />;
}
