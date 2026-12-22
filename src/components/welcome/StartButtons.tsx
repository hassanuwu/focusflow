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
    <div className="flex flex-wrap gap-3">
      <Button size="lg" className="h-12 bg-[#b5a9fb] px-6 text-base text-[#14102e] hover:bg-[#c6bdfc]" disabled={saving} onClick={() => start(true)}>
        {saving && choice === "sample" ? "Setting up the term" : "Try it with a sample term"}
      </Button>
      <Button size="lg" variant="ghost" className="h-12 px-6 text-base text-navy-foreground hover:bg-navy-raised hover:text-navy-foreground dark:hover:bg-navy-raised" disabled={saving} onClick={() => start(false)}>
        {saving && choice === "empty" ? "Opening" : "Start empty"}
      </Button>
    </div>
  );
}
