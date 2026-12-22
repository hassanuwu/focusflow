"use client";
import { useEffect } from "react";
import { flushAll, resumeDrafts } from "./drafts";

/** Saves text left over from an earlier visit, and saves at once when the tab is hidden or the connection returns. */
export function ResumeDrafts() {
  useEffect(() => {
    resumeDrafts();
    const onHide = () => document.visibilityState === "hidden" && flushAll();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("online", flushAll);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("online", flushAll);
    };
  }, []);
  return null;
}
