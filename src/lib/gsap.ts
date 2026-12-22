"use client";
// The one place where GSAP is set up. Import gsap and useGSAP from here.
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, Flip, ScrollTrigger);
gsap.defaults({ duration: 0.35, ease: "power2.out" });

/** Wrap animations in gsap.matchMedia().add(MOTION_OK, ...) so "reduce motion" switches them off. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

export { Flip, gsap, ScrollTrigger, useGSAP };
