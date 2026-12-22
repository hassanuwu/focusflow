import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-medium tracking-tight">This page does not exist</h1>
      <p className="text-muted-foreground">It may have been deleted, or the address has a typo.</p>
      <Button asChild size="lg" className="h-10 px-4"><Link href="/dashboard">Go to Today</Link></Button>
    </main>
  );
}
