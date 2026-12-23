"use client";
import Link from "next/link";
import { useRef } from "react";
import type { Report } from "@/lib/analytics";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { SENTENCE } from "./Scene";

/** Deadlines and the goal need no graph, only their sentences. The words light up one after another. */
export function LastWords({ report }: { report: Report }) {
  const root = useRef<HTMLElement>(null);
  const { deadlines, goal } = report;

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.from("[data-word]", { opacity: 0.12, duration: 0.5, stagger: 0.07, scrollTrigger: { trigger: root.current, start: "top 45%", once: true } });
      });
    },
    { scope: root, dependencies: [deadlines.title, goal.title], revertOnUpdate: true },
  );

  return (
    <section ref={root} id="goals" data-scene aria-labelledby="deadline-title" className="flex min-h-svh flex-col justify-center gap-16 pt-20 pb-32 md:gap-20">
      <div>
        <h2 id="deadline-title" className={`${SENTENCE} max-w-[20ch]`}><Words text={deadlines.title} /></h2>
        <DeadlineNote data={deadlines} />
      </div>
      <h2 className={`${SENTENCE} max-w-[20ch]`}><Words text={goal.title} /></h2>
    </section>
  );
}

function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i) => <span key={i}>{i > 0 && " "}<span data-word>{word}</span></span>);
}

export function DeadlineNote({ data: { late, overdue, dueToday } }: { data: Report["deadlines"] }) {
  const parts = [
    late > 0 && `${late} finished late.`,
    overdue > 0 && `${overdue} still open.`,
    dueToday > 0 && `${dueToday} due today ${dueToday === 1 ? "is" : "are"} not counted yet.`,
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <p className="mt-4 text-sm text-muted-foreground">
      {parts.join(" ")}
      {overdue + dueToday > 0 && <Link href="/tasks" className="ml-2 inline-block py-2.5 text-foreground underline underline-offset-4">See tasks</Link>}
    </p>
  );
}
