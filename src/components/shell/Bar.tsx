"use client";
import { Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { useTimerWatcher } from "@/components/focus/useTimerWatcher";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { formatClock, useSecondsLeft, useTimer } from "@/lib/timer";
import { cn } from "@/lib/utils";
import { BAR_LINKS, CORNER_LINKS, WIDE_LINKS, type NavLink } from "./links";
import { openQuickCapture } from "./QuickCapture";

const item = "relative grid h-11 place-items-center rounded-full px-3 text-[0.8125rem] outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring sm:px-4 sm:text-sm";

/** The whole navigation: one strip of glass. It is on every page, so the timer is watched from here. */
export function Bar() {
  const pathname = usePathname();
  const timer = useTimer();
  const seconds = useSecondsLeft();
  useTimerWatcher(timer, seconds);
  const [more, setMore] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const light = useRef<HTMLSpanElement>(null);

  // One pane of light slides to the page you open.
  useGSAP(
    () => {
      const place = (moving: boolean) => {
        const active = bar.current?.querySelector<HTMLElement>("[data-active=true]");
        if (!active?.offsetWidth) return void gsap.set(light.current, { autoAlpha: 0 });
        const target = { x: active.offsetLeft, width: active.offsetWidth, autoAlpha: 1 };
        const placed = Number(gsap.getProperty(light.current, "opacity")) > 0;
        if (moving && placed && window.matchMedia(MOTION_OK).matches) gsap.to(light.current, { ...target, duration: 0.55, ease: "elastic.out(1, 0.8)" });
        else gsap.set(light.current, target);
      };
      place(true);
      const settle = () => place(false);
      window.addEventListener("resize", settle);
      void document.fonts.ready.then(settle);
      return () => window.removeEventListener("resize", settle);
    },
    { dependencies: [pathname, seconds !== null] },
  );

  const isActive = (href: string) => pathname.startsWith(href);
  const link = ({ href, label }: NavLink, className?: string) => {
    const counting = href === "/focus" && seconds !== null && !isActive(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={isActive(href) ? "page" : undefined}
        data-active={isActive(href)}
        className={cn(item, isActive(href) ? "text-foreground" : "text-muted-foreground hover:text-foreground", className)}
      >
        {counting ? (
          <span className="font-medium text-foreground tabular-nums">
            <span className="sr-only">Focus timer, </span>
            {formatClock(seconds)}
          </span>
        ) : (
          label
        )}
      </Link>
    );
  };
  const hidden = [...WIDE_LINKS, ...CORNER_LINKS];

  return (
    <nav
      ref={bar}
      aria-label="Main"
      className="glass quiet fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-30 flex -translate-x-1/2 items-center rounded-full p-1.5 md:bottom-6"
    >
      <span ref={light} className="invisible absolute top-1.5 left-0 h-11 rounded-full bg-white/12 opacity-0 shadow-[inset_0_1px_0_rgb(255_255_255/0.22)]" aria-hidden />
      {BAR_LINKS.map((entry) => link(entry))}
      {WIDE_LINKS.map((entry) => link(entry, "max-md:hidden"))}
      <Sheet open={more} onOpenChange={setMore}>
        <SheetTrigger data-active={hidden.some((entry) => isActive(entry.href))} className={cn(item, "md:hidden", hidden.some((entry) => isActive(entry.href)) ? "text-foreground" : "text-muted-foreground")}>
          More
        </SheetTrigger>
        <SheetContent side="bottom" aria-describedby={undefined} className="rounded-t-3xl pb-[env(safe-area-inset-bottom)]">
          <SheetHeader>
            <SheetTitle className="sr-only">More pages</SheetTitle>
          </SheetHeader>
          <div className="grid gap-1 px-4 pb-6 text-2xl font-light">
            {hidden.map(({ href, label }) => (
              <Link key={href} href={href} onClick={() => setMore(false)} className="rounded-xl px-3 py-2.5 active:bg-muted">
                {label}
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
      <button
        type="button"
        onClick={openQuickCapture}
        aria-label="Add a task"
        aria-keyshortcuts="C"
        className="ml-1 grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground outline-none transition-transform duration-200 hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95"
      >
        <Plus className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </nav>
  );
}
