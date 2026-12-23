"use client";
import { Dialog } from "radix-ui";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { NoteListItem } from "./NoteList";
import { NotesPanel } from "./NotesPanel";
import { useSlash } from "./useSlash";
import { AROUND_TEXT } from "./useStill";

const word = "h-11 rounded-md px-1 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring";

/** All notes on a sheet of glass that slides over the open one. */
export function NotesDrawer({ items, openId, query }: { items: NoteListItem[]; openId: string; query: string }) {
  const [open, setOpen] = useState(false);
  const [shownId, setShownId] = useState(openId);
  const trigger = useRef<HTMLButtonElement>(null);
  const picked = useRef(false);
  useSlash(() => setOpen(true));

  // The sheet waits until the picked note is there.
  if (openId !== shownId) {
    setShownId(openId);
    setOpen(false);
  }

  const onOpenChange = (next: boolean) => {
    picked.current = false;
    setOpen(next);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <div className={cn("absolute top-4 left-4 z-10 md:left-15", AROUND_TEXT)}>
        <Dialog.Trigger ref={trigger} aria-keyshortcuts="/" className={word}>
          All notes
        </Dialog.Trigger>
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45 duration-300 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const sheet = event.currentTarget as HTMLElement;
            // On a phone the keyboard would cover the list.
            const byTouch = window.matchMedia("(pointer: coarse)").matches;
            (byTouch ? sheet : sheet.querySelector<HTMLElement>("[role=searchbox]"))?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const title = document.querySelector<HTMLElement>("[data-open-title]");
            (picked.current ? title : trigger.current)?.focus({ preventScroll: true });
          }}
          className="glass fixed inset-y-0 left-0 z-50 w-[min(29rem,calc(100vw-1.5rem))] overflow-y-auto overscroll-contain rounded-r-[1.75rem] px-6 pt-4 pb-10 outline-none ease-[cubic-bezier(0.2,0.9,0.25,1)] data-open:animate-in data-open:duration-500 data-open:slide-in-from-left-full data-closed:animate-out data-closed:duration-300 data-closed:slide-out-to-left-full motion-reduce:animate-none md:px-8"
        >
          <div className="mb-4 flex items-center justify-between">
            <Dialog.Title className="text-sm font-normal text-muted-foreground">All notes</Dialog.Title>
            <Dialog.Close className={cn(word, "-mr-1")}>Close</Dialog.Close>
          </div>
          <NotesPanel
            items={items}
            openId={openId}
            query={query}
            onPick={(id) => {
              picked.current = true;
              if (id === openId) setOpen(false);
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
