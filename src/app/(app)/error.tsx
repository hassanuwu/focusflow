"use client";
import { Button } from "@/components/ui/button";

export default function AppError({ retry }: { error: Error; retry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 py-16">
      <h1 className="text-2xl font-medium tracking-tight">This page could not load</h1>
      <p className="text-muted-foreground">Check that the database is running, then try again.</p>
      <Button size="lg" className="h-10 px-4" onClick={retry}>Try again</Button>
    </div>
  );
}
