"use client";
import { useRef } from "react";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";

/** When the page opens, everything marked data-clear comes up from top to bottom, and data-clear="frost" also gets sharp.
 *  Only big words are frosted: blur is slow to draw. */
export function ClearIn({ children, className }: { children: React.ReactNode; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const parts = gsap.utils.toArray("[data-clear]", root.current);
        if (parts.length === 0) return;
        gsap.from(parts, { opacity: 0, y: 14, duration: 0.7, ease: "power3.out", stagger: { amount: 0.3 }, clearProps: "opacity,transform" });
        const frosted = gsap.utils.toArray("[data-clear=frost]", root.current);
        if (frosted.length > 0) gsap.from(frosted, { filter: "blur(16px)", duration: 0.9, ease: "power2.out", stagger: { amount: 0.3 }, clearProps: "filter" });
      });
    },
    { scope: root },
  );
  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
