"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { toast } from "sonner";
import { finishIfDue, forgetSaved, formatClock, readTimer, updateTimer, type Timer } from "@/lib/timer";
import { saveFocusSession } from "@/server/focus";
import type { Session } from "./session";
import { playEndSound } from "./sound";

const RETRY_MS = 15_000;
const saving = new Set<number>();
const savedHere = new Set<number>();

async function save(session: Session) {
  if (saving.has(session.startedAt)) return;
  saving.add(session.startedAt);
  try {
    const result = await saveFocusSession(session);
    savedHere.add(session.startedAt);
    updateTimer((timer) => forgetSaved(timer, session.startedAt));
    if (!result.ok) toast.error(result.error);
  } catch {
    toast.error("Your session is not saved yet. It will be sent again in a moment", { id: "session-unsaved" });
  } finally {
    saving.delete(session.startedAt);
  }
}

/** Ends a phase when its time is up and saves finished sessions, whatever page is open. */
export function useTimerWatcher(timer: Timer | undefined, seconds: number | null) {
  const router = useRouter();
  const pathname = usePathname();
  const endsAt = timer?.endsAt ?? null;
  const unsaved = timer?.unsaved;

  const finish = useEffectEvent(() => {
    const { phase } = readTimer();
    let ended = false;
    updateTimer((current) => {
      const next = finishIfDue(current, Date.now());
      ended = next !== current;
      return next;
    });
    // With two tabs open only the one that ended the phase says so.
    if (!ended) return;
    playEndSound();
    if (pathname === "/focus") return;
    toast(phase === "focus" ? "Focus session finished" : "Break is over", {
      action: { label: "Open timer", onClick: () => router.push("/focus") },
    });
  });

  useEffect(() => {
    if (endsAt !== null && seconds === 0) finish();
  }, [endsAt, seconds]);

  useEffect(() => {
    if (!unsaved?.length) return;
    const saveAll = () => unsaved.forEach((session) => void save(session));
    saveAll();
    const retry = setInterval(saveAll, RETRY_MS);
    return () => clearInterval(retry);
  }, [unsaved]);

  // Saving refreshes the page it was sent from. When another tab did it, this page has to ask for the new data.
  const confirmed = timer?.last && timer.unsaved.length === 0 ? timer.last.startedAt : null;
  const known = useRef<number | null>(undefined);
  useEffect(() => {
    if (timer === undefined) return;
    const news = known.current !== undefined && confirmed !== null && confirmed !== known.current;
    if (news && !savedHere.has(confirmed)) router.refresh();
    known.current = confirmed;
  }, [timer, confirmed, router]);

  // The tab title counts down in front of whatever title the page has.
  useEffect(() => {
    if (endsAt === null || seconds === null) return;
    const plain = document.title.replace(/^\d+:\d\d · /, "");
    document.title = `${formatClock(seconds)} · ${plain}`;
    return () => {
      document.title = document.title.replace(/^\d+:\d\d · /, "");
    };
  }, [endsAt, seconds, pathname]);
}
