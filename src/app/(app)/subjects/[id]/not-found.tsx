import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SubjectNotFound() {
  return (
    <div className="grid justify-items-start gap-8">
      <h1 className="text-5xl leading-none font-extralight tracking-[-0.04em] text-balance md:text-6xl">This subject is not here</h1>
      <Button variant="ghost" className="glass h-11 rounded-full px-5 text-base font-normal" asChild>
        <Link href="/subjects">See all subjects</Link>
      </Button>
    </div>
  );
}
