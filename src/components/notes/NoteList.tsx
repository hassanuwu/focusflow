"use client";
import { Pin } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { SubjectDot } from "@/components/common/SubjectDot";
import { Flip, MOTION_OK, useGSAP } from "@/lib/gsap";
import { notesAddress } from "@/lib/note-address";
import type { Piece } from "@/lib/note-search";
import { cn } from "@/lib/utils";

export type NoteListItem = {
  id: string;
  title: Piece[];
  excerpt: Piece[];
  pinned: boolean;
  edited: string;
  subject: { name: string; color: string } | null;
};

function Marked({ pieces }: { pieces: Piece[] }) {
  return pieces.map((piece, i) =>
    piece.match ? (
      <mark key={i} className="bg-transparent font-medium text-foreground underline decoration-2 underline-offset-3">
        {piece.text}
      </mark>
    ) : (
      piece.text
    ),
  );
}

export function NoteList({
  items, openId, picked, query,
}: {
  items: NoteListItem[];
  openId: string | null;
  /** False when the note is only open because it is the first one. */
  picked: boolean;
  query: string;
}) {
  const list = useRef<HTMLUListElement>(null);
  const before = useRef<{ order: string; places: Flip.FlipState } | null>(null);
  const order = items.map((item) => item.id).join();

  // A saved or pinned note moves up the list. Searching just shows the new list.
  useGSAP(
    () => {
      const rows = list.current!.children;
      const last = before.current;
      const sameNotes = last?.order.split(",").sort().join() === order.split(",").sort().join();
      if (last && sameNotes && last.order !== order && window.matchMedia(MOTION_OK).matches) {
        Flip.from(last.places, { targets: rows, duration: 0.3, ease: "power2.inOut" });
      }
      before.current = { order, places: Flip.getState(rows) };
    },
    { dependencies: [order], scope: list },
  );

  return (
    <ul ref={list} className="-mx-3 min-h-0 md:overflow-y-auto md:pb-4">
      {items.map((item) => {
        const isOpen = item.id === openId;
        return (
          <li key={item.id} data-flip-id={item.id}>
            <Link
              href={notesAddress(item.id, query)}
              aria-current={isOpen && picked ? "true" : undefined}
              className={cn(
                "block rounded-lg px-3 py-3 text-sm outline-none transition-colors hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                isOpen && "md:bg-muted md:hover:bg-muted",
              )}
            >
              <span className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate font-medium">
                  <Marked pieces={item.title} />
                </span>
                {item.pinned && (
                  <>
                    <Pin className="size-3 shrink-0 self-center fill-current text-muted-foreground" aria-hidden />
                    <span className="sr-only">Pinned</span>
                  </>
                )}
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{item.edited}</span>
              </span>
              <span className="mt-0.5 line-clamp-2 text-muted-foreground">
                {item.excerpt.length > 0 ? <Marked pieces={item.excerpt} /> : "Empty"}
              </span>
              {item.subject && (
                <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <SubjectDot color={item.subject.color} />
                  {item.subject.name}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
