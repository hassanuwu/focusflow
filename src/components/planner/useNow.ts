"use client";
import { useEffect, useState } from "react";
import { nowIn, type Day } from "@/lib/days";

/** The current day and minute in the user's time zone. Starts from the server's answer and stays fresh. */
export function useNow(timezone: string, initial: { day: Day; minute: number }) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const timer = setInterval(() => setNow(nowIn(timezone)), 20_000);
    return () => clearInterval(timer);
  }, [timezone]);
  return now;
}
