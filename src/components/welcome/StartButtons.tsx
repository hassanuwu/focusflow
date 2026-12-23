"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { startWorkspace } from "@/server/workspace";

export function StartButtons() {
  const [saving, startSaving] = useTransition();
  const [choice, setChoice] = useState<"sample" | "empty">();
  const start = (sample: boolean) => {
    setChoice(sample ? "sample" : "empty");
    startSaving(() => startWorkspace({ sample, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }));
  };
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Button className="h-13 rounded-full px-8 text-base transition-transform duration-200 hover:scale-[1.03] active:scale-[0.97]" disabled={saving} onClick={() => start(true)}>
        {saving && choice === "sample" ? "Setting up the term" : "Try it with a sample term"}
      </Button>
      <Button variant="ghost" className="glass h-13 rounded-full px-8 text-base" disabled={saving} onClick={() => start(false)}>
        {saving && choice === "empty" ? "Opening" : "Start empty"}
      </Button>
    </div>
  );
}
