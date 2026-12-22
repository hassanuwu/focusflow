import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Logo } from "@/components/shell/Logo";
import { DayCurve } from "@/components/welcome/DayCurve";
import { StartButtons } from "@/components/welcome/StartButtons";
import { findUser } from "@/server/user";
import dashboard from "../../docs/images/dashboard.png";
import planner from "../../docs/images/planner.png";

export const metadata: Metadata = { title: { absolute: "FocusFlow: study smarter, stay focused, get things done" } };

const PARTS = [
  ["Tasks", "Assignments with a subject, a due date and an honest guess of how long they take."],
  ["Study plan", "Fills the free time you have today with the work that is due first."],
  ["Focus timer", "Counts a session down, keeps going when you change page, and remembers what you worked on."],
  ["Timetable", "Classes repeat every week. Study time and exams go around them."],
  ["Habits", "Pick the days that count. A streak only breaks on a day you planned."],
  ["Notes", "Markdown, saved while you type, searchable by subject."],
  ["Analytics", "Where your hours went, and when in the day you work best."],
];

export default async function WelcomePage() {
  if (await findUser()) redirect("/dashboard");
  return (
    <main className="bg-navy text-navy-foreground">
      <section className="flex min-h-svh flex-col overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-5 pt-6 md:px-8 md:pt-8">
          <p className="flex items-center gap-2.5 font-medium"><Logo className="size-5" />FocusFlow</p>
        </div>
        <div className="mx-auto w-full max-w-6xl px-5 pt-14 md:px-8 md:pt-[9vh]">
          <h1 className="max-w-[13ch] text-[clamp(2.75rem,7vw,5.25rem)] leading-[1.02] font-medium tracking-[-0.035em]">
            Study smarter. Stay focused. Get things done.
          </h1>
          <p className="mt-6 max-w-[46ch] text-lg text-navy-muted">
            FocusFlow puts classes, assignments and study time on one line, so you can see what today can really hold.
          </p>
          <div className="mt-8"><StartButtons /></div>
          <p className="mt-4 text-sm text-navy-muted">No account. Your workspace stays with this browser.</p>
        </div>
        <div className="mt-auto pt-12 pb-10"><DayCurve /></div>
      </section>

      <section className="bg-background text-foreground">
        <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-28">
          <div className="grid gap-8 md:grid-cols-[1fr_1fr] md:items-end">
            <h2 className="text-3xl font-medium tracking-tight md:text-4xl">Open it and know what to do next</h2>
            <p className="max-w-[52ch] text-muted-foreground">
              Today shows your classes, what is due and a plan that fits the hours you have left. Tick something off and the line moves with you.
            </p>
          </div>
          <Image src={dashboard} alt="The Today page: the day line, tasks due today, a study plan and the focus score" sizes="(min-width: 1152px) 1088px, 95vw" className="mt-10 rounded-xl border" />
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-20 md:px-8 md:pb-28">
          <div className="grid gap-12 md:grid-cols-[17rem_1fr] md:gap-16">
            <h2 className="text-3xl font-medium tracking-tight">Everything for one term</h2>
            <dl className="divide-y">
              {PARTS.map(([name, text]) => (
                <div key={name} className="grid gap-1 py-4 first:pt-0 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="font-medium">{name}</dt>
                  <dd className="text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Image src={planner} alt="The planner: a week with classes, study blocks and an exam" sizes="(min-width: 1152px) 1088px, 95vw" className="mt-16 rounded-xl border" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
        <h2 className="max-w-[18ch] text-3xl font-medium tracking-tight md:text-4xl">See it with a full term already in it</h2>
        <div className="mt-8"><StartButtons /></div>
      </section>
    </main>
  );
}
