"use client";
import { Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { notesAddress } from "@/lib/note-address";

const SEARCH_AFTER_MS = 200;

export function NoteSearch({ query }: { query: string }) {
  const router = useRouter();
  const openNote = useSearchParams().get("note");
  const [text, setText] = useState(query);
  const [shown, setShown] = useState(query);
  const typed = useRef<number>(undefined);
  const input = useRef<HTMLInputElement>(null);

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
    <div className="relative mb-3">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        ref={input}
        role="searchbox"
        aria-label="Search notes"
        placeholder="Search notes"
        value={text}
        maxLength={200}
        onChange={(event) => search(event.target.value)}
        className="h-10 px-9 md:h-9"
      />
      {text && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            search("");
            input.current?.focus();
          }}
          className="absolute top-0 right-0 grid h-full w-10 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
