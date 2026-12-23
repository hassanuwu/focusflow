"use client";
import Link, { useLinkStatus } from "next/link";
import { useRef } from "react";
import { useGSAP } from "@/lib/gsap";
import { notesAddress } from "@/lib/note-address";
import type { Piece } from "@/lib/note-search";
import { cn } from "@/lib/utils";
import { SlidingRows } from "./SlidingRows";
import { departFrom, landTitle, leaveTitle } from "./titleFlight";

export type NoteListItem = {
  id: string;
  title: Piece[];
  excerpt: Piece[];
  pinned: boolean;
  edited: string;
  subject: { name: string } | null;
};

function Marked({ pieces }: { pieces: Piece[] }) {
  return pieces.map((piece, i) =>
    piece.match ? (
      <mark key={i} className="bg-transparent text-foreground underline decoration-1 underline-offset-[0.2em]">
        {piece.text}
      </mark>
    ) : (
      piece.text
    ),
  );
}

type ListProps = {
  items: NoteListItem[];
  openId: string | null;
  query: string;
  /** For a list that stays on screen while the note opens. */
  onPick?: (id: string) => void;
};

/** Big titles that slide to their new place when a search or a pin changes the order. */
export function NoteList({ items, openId, query, onPick }: ListProps) {
  return (
    <SlidingRows>
      <ul>
        {items.map((item, i) => (
          // The space under the last pinned note is what sets the pinned ones apart.
          <li key={item.id} data-flip-id={item.id} className={cn(item.pinned && items[i + 1]?.pinned === false && "pb-8")}>
            <Row item={item} place={i} isOpen={item.id === openId} query={query} onPick={onPick} />
          </li>
        ))}
      </ul>
    </SlidingRows>
  );
}

function Row({ item, place, isOpen, query, onPick }: { item: NoteListItem; place: number; isOpen: boolean } & Pick<ListProps, "query" | "onPick">) {
  const row = useRef<HTMLAnchorElement>(null);
  const title = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    const shown = title.current!;
    if (landTitle(item.id, shown)) row.current!.style.animation = "none";
    return () => leaveTitle(item.id, shown);
  });

  return (
    <Link
      ref={row}
      href={notesAddress(item.id, query)}
      aria-current={isOpen ? "true" : undefined}
      onClick={() => {
        if (!onPick) return;
        departFrom(item.id, title.current!);
        onPick(item.id);
      }}
      style={{ animationDelay: `${Math.min(place, 8) * 55}ms` }}
      className="group/row block rounded-xl py-3.5 outline-none animate-in fade-in-0 blur-in-8 slide-in-from-bottom-4 fill-mode-backwards duration-700 ease-out focus-visible:ring-2 focus-visible:ring-ring motion-reduce:animate-none"
    >
      <span className="flex items-baseline gap-6">
        <span
          ref={title}
          className={cn(
            "block min-w-0 text-[clamp(1.625rem,5cqw,2.75rem)] leading-[1.15] font-extralight tracking-[-0.035em] break-words transition-colors duration-300 group-hover/row:text-foreground group-focus-visible/row:text-foreground",
            isOpen ? "text-foreground" : "text-foreground/75",
          )}
        >
          <Marked pieces={item.title} />
        </span>
        <span className="ml-auto shrink-0 text-sm text-muted-foreground opacity-0 transition-opacity duration-300 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 max-md:sr-only @max-2xl:sr-only">
          {[item.pinned && "Pinned", item.subject?.name, item.edited].filter(Boolean).join(", ")}
        </span>
      </span>
      <Excerpt pieces={item.excerpt} />
    </Link>
  );
}

/** One line of the note. It breathes while the note is on its way. */
function Excerpt({ pieces }: { pieces: Piece[] }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("mt-1 block max-w-[38rem] truncate text-muted-foreground", pending && "animate-pulse delay-200 motion-reduce:animate-none")}>
      {pieces.length > 0 ? <Marked pieces={pieces} /> : "Empty"}
    </span>
  );
}
