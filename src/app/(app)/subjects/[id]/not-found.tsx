import Link from "next/link";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";

export default function SubjectNotFound() {
  return (
    <EmptyState title="This subject is not here" text="It may have been deleted, or the address has a mistake in it.">
      <Button variant="outline" className="h-10 px-3 md:h-9" asChild>
        <Link href="/subjects">See all subjects</Link>
      </Button>
    </EmptyState>
  );
}
