"use client";
import { useEffect, useEffectEvent } from "react";

const TYPING = "input, textarea, select, [contenteditable=true], [role=alertdialog], [role=listbox]";

/** The / key, as long as nobody is typing. */
export function useSlash(press: () => void) {
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "/" || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest(TYPING)) return;
    event.preventDefault();
    press();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);
}
