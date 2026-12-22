"use client";
import { useRef } from "react";
import { SubjectDot } from "@/components/common/SubjectDot";
import { formatDuration, formatTime } from "@/lib/days";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

export type SessionRow = {
  id: string;
  startMinute: number;
  minutes: number;
  completed: boolean;
  task: string | null;
  subject: { name: string; color: string } | null;
};

export function TodaySessions({ sessions, goalMinutes }: { sessions: SessionRow[]; goalMinutes: number }) {
  const total = sessions.reduce((sum, session) => sum + session.minutes, 0);
  const share = Math.min(1, total / goalMinutes);
  const bar = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  useGSAP(
    () => {
      if (placed.current && window.matchMedia(MOTION_OK).matches) gsap.to(bar.current, { scaleX: share, duration: 0.45 });
      else gsap.set(bar.current, { scaleX: share });
      placed.current = true;
    },
    { dependencies: [share] },
  );

  return (
    <section aria-labelledby="today-sessions" className="mt-10 md:mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="today-sessions" className="text-lg font-medium">Today</h2>
        <p className="text-sm text-muted-foreground tabular-nums">
          <span className="text-foreground">{formatDuration(total)}</span> of {formatDuration(goalMinutes)} goal
        </p>
      </div>
      <div className="mt-3 h-0.5 bg-border" aria-hidden>
        <div ref={bar} className="h-full origin-left bg-mint" style={{ transform: `scaleX(${share})` }} />
      </div>
      {sessions.length === 0 ? (
        <p className="py-6 text-sm text-muted-foreground">No sessions yet. The first one you finish shows up here.</p>
      ) : (
        <ol className="divide-y">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-baseline gap-4 py-3 tabular-nums">
              <span className="w-11 shrink-0 text-sm text-muted-foreground">{formatTime(session.startMinute)}</span>
              <span className="min-w-0 flex-1">
                {session.task ? <span className="break-words">{session.task}</span> : session.subject ? <SubjectName subject={session.subject} /> : "Focus"}
                <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground empty:hidden">
                  {session.task && session.subject && <SubjectName subject={session.subject} />}
                  {!session.completed && <span>Ended early</span>}
                </span>
              </span>
              <span className="shrink-0">{formatDuration(session.minutes)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function SubjectName({ subject }: { subject: { name: string; color: string } }) {
  return (
    <span className="flex items-center gap-1.5">
      <SubjectDot color={subject.color} />
      {subject.name}
    </span>
  );
}
