"use client";
import { Menu, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { MAIN_LINKS, MORE_LINKS } from "./links";
import { openQuickCapture } from "./QuickCapture";

const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs outline-none focus-visible:text-white";

export function MobileNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const inMore = MORE_LINKS.some((link) => pathname.startsWith(link.href));

  return (
    <>
      <button
        type="button"
        onClick={openQuickCapture}
        aria-label="Add a task"
        className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 grid size-13 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:hidden"
      >
        <Plus className="size-5" aria-hidden />
      </button>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex bg-navy pb-[env(safe-area-inset-bottom)] md:hidden">
        {MAIN_LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(item, active ? "text-navy-foreground" : "text-navy-muted")}>
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              {label}
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger className={cn(item, inMore ? "text-navy-foreground" : "text-navy-muted")}>
            <Menu className="size-5" strokeWidth={1.75} aria-hidden />
            More
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby={undefined} className="pb-[env(safe-area-inset-bottom)]">
            <SheetHeader>
              <SheetTitle>More</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col px-2 pb-4">
              {MORE_LINKS.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className="flex h-12 items-center gap-3 rounded-lg px-3 active:bg-muted">
                  <Icon className="size-5 text-muted-foreground" strokeWidth={1.75} aria-hidden />
                  {label}
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </>
  );
}
