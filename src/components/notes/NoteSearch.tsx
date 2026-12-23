"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { notesAddress } from "@/lib/note-address";
import { useSlash } from "./useSlash";

const SEARCH_AFTER_MS = 200;

export function NoteSearch({ query }: { query: string }) {
  const router = useRouter();
  const openNote = useSearchParams().get("note");
  const [text, setText] = useState(query);
  const [shown, setShown] = useState(query);
  const typed = useRef<number>(undefined);
  const input = useRef<HTMLInputElement>(null);
  useSlash(() => input.current?.focus());

  // The address changed: by this search, or by the back button or "New note".
  if (query !== shown) {
    setShown(query);
    if (!text.startsWith(query) || query === "") setText(query);
  }

  useEffect(() => () => window.clearTimeout(typed.current), []);

  const search = (next: string) => {
    setText(next);
    window.clearTimeout(typed.current);
    typed.current = window.setTimeout(() => router.replace(notesAddress(openNote, next), { scroll: false }), SEARCH_AFTER_MS);
  };

  return (
    <div className="flex min-w-0 flex-1 items-center border-b border-transparent transition-colors focus-within:border-foreground/60">
      <input
        ref={input}
        role="searchbox"
        aria-label="Search notes"
        aria-keyshortcuts="/"
        placeholder="Search"
        value={text}
        maxLength={200}
        onChange={(event) => search(event.target.value)}
        className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            search("");
            input.current?.focus();
          }}
          className="h-11 rounded-md px-2 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          Clear
        </button>
      )}
    </div>
  );
}
