"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { TimerStatus } from "@/components/focus/TimerStatus";
import { MAIN_LINKS, MORE_LINKS, type NavLink } from "./links";
import { Logo } from "./Logo";
import { QuickCaptureButton } from "./QuickCapture";

export function Sidebar() {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  // One highlight slides between the links instead of each link lighting up on its own.
  useGSAP(
    () => {
      const active = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
      if (!active || !marker.current) {
        gsap.set(marker.current, { autoAlpha: 0 });
        return;
      }
      const target = { y: active.offsetTop, height: active.offsetHeight, autoAlpha: 1 };
      const placed = Number(gsap.getProperty(marker.current, "opacity")) > 0;
      if (placed && window.matchMedia(MOTION_OK).matches) gsap.to(marker.current, { ...target, ease: "power3.out" });
      else gsap.set(marker.current, target);
    },
    { dependencies: [pathname] },
  );

  const link = ({ href, label, icon: Icon }: NavLink) => {
    const active = pathname.startsWith(href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#b5a9fb]",
          active ? "text-navy-foreground" : "text-navy-muted hover:text-navy-foreground",
        )}
      >
        <Icon className="size-4" strokeWidth={1.75} aria-hidden />
        {label}
      </Link>
    );
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col bg-navy px-3 py-5 text-navy-foreground md:flex">
      <Link href="/dashboard" className="mb-6 flex items-center gap-2.5 rounded-lg px-3 font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#b5a9fb]">
        <Logo className="size-5" />
        FocusFlow
      </Link>
      <QuickCaptureButton />
      <nav ref={nav} aria-label="Main" className="relative mt-5 flex flex-col gap-0.5">
        <span ref={marker} className="invisible absolute inset-x-0 top-0 rounded-lg bg-navy-raised opacity-0" aria-hidden />
        {MAIN_LINKS.map(link)}
        <div className="h-4" />
        {MORE_LINKS.map(link)}
      </nav>
      <div className="mt-auto">
        <TimerStatus />
      </div>
    </aside>
  );
}
