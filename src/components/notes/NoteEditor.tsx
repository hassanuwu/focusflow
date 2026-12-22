"use client";
import { ArrowLeft, Pin } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useId, useOptimistic, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { SubjectSelect, type SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toggleTask } from "@/lib/markdown-edit";
import { notesAddress } from "@/lib/note-address";
import type { NoteVersion } from "@/lib/note-draft";
import { cn } from "@/lib/utils";
import { setNotePinned, setNoteSubject } from "@/server/notes";
import { DeleteNote } from "./DeleteNote";
import { editNote, flushNote, getDraft, keepMine, newest, subscribe, takeOther } from "./drafts";
import { NoteText } from "./NoteText";
import { SaveState } from "./SaveState";
import { WritingArea } from "./WritingArea";

type OpenNote = NoteVersion & { id: string; pinned: boolean; subjectId: string | null };

export function NoteEditor({
  note, subjects, query, picked,
}: {
  note: OpenNote;
  subjects: SubjectOption[];
  query: string;
  picked: boolean;
}) {
  const subjectField = useId();
  const draft = useSyncExternalStore(subscribe, () => getDraft(note.id), () => undefined);
  const { title, body } = newest(note, draft);
  const [mode, setMode] = useState<"read" | "write">(note.title || note.body ? "read" : "write");
  const [, startSaving] = useTransition();
  const [pinned, showPinned] = useOptimistic(note.pinned);
  const [subjectId, showSubject] = useOptimistic(note.subjectId);

  // Leaving this note, or the page, saves what was typed last.
  useEffect(() => () => void flushNote(note.id), [note.id]);

  // The first note is open without being in the address. Once it is used, keep it open even if the order changes.
  const pick = () => {
    if (!picked) window.history.replaceState(null, "", notesAddress(note.id, query));
  };

  const tickTask = useCallback(
    (itemStart: number) => editNote(note.id, note, { body: toggleTask(newest(note, getDraft(note.id)).body, itemStart) }),
    [note],
  );

  const pin = () =>
    startSaving(async () => {
      showPinned(!pinned);
      const result = await setNotePinned({ id: note.id, pinned: !pinned });
      if (!result.ok) toast.error(result.error);
    });

  const chooseSubject = (next: string | null) =>
    startSaving(async () => {
      showSubject(next);
      const result = await setNoteSubject({ id: note.id, subjectId: next });
      if (!result.ok) toast.error(result.error);
    });

  return (
    <article onPointerDownCapture={pick} onFocusCapture={pick}>
      <div className="mb-6 flex items-center gap-1 md:mb-8">
        <Button asChild variant="ghost" className="-ml-2 h-10 md:hidden">
          <Link href={notesAddress(null, query)}>
            <ArrowLeft aria-hidden />
            All notes
          </Link>
        </Button>
        <div role="group" aria-label="View" className="flex rounded-lg bg-muted p-1 max-md:ml-auto">
          {(["read", "write"] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={mode === name}
              onClick={() => setMode(name)}
              className={cn(
                "h-8 rounded-md px-3 text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 max-md:h-9 md:h-7",
                mode === name ? "bg-card font-medium dark:bg-input" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {name === "read" ? "Read" : "Write"}
            </button>
          ))}
        </div>
        <div className="flex md:ml-auto">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="size-10 md:size-9" aria-label="Pin note" aria-pressed={pinned} onClick={pin}>
                <Pin className={cn(pinned ? "fill-current" : "text-muted-foreground")} aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{pinned ? "Unpin" : "Pin to the top"}</TooltipContent>
          </Tooltip>
          <DeleteNote id={note.id} title={title} query={query} />
        </div>
      </div>

      {mode === "read" ? (
        <h2 className="text-[1.75rem] leading-9 font-medium tracking-tight text-balance break-words">{title || "Untitled"}</h2>
      ) : (
        <input
          value={title}
          maxLength={160}
          autoFocus={!note.title && !note.body}
          aria-label="Title"
          placeholder="Title"
          onChange={(event) => editNote(note.id, note, { title: event.target.value })}
          className="block w-full bg-transparent text-[1.75rem] leading-9 font-medium tracking-tight outline-none placeholder:text-muted-foreground"
        />
      )}
      <div className="mt-2 mb-7 flex min-h-10 flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
        <label htmlFor={subjectField} className="sr-only">
          Subject
        </label>
        <div className="-ml-2 [&>button]:h-10 [&>button]:w-auto [&>button]:border-transparent [&>button]:px-2 [&>button]:hover:bg-muted md:[&>button]:h-8 dark:[&>button]:bg-transparent">
          <SubjectSelect id={subjectField} subjects={subjects} value={subjectId} onChange={chooseSubject} />
        </div>
        <SaveState draft={draft} onRetry={() => void flushNote(note.id)} />
      </div>

      {draft?.state === "conflict" && (
        <div role="alert" className="mb-7 border-y py-4 text-sm">
          <p>This note was also changed in another tab. Keep the text you see here, or take the other version?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button className="h-10 md:h-8" onClick={() => keepMine(note.id)}>
              Keep this text
            </Button>
            <Button variant="outline" className="h-10 md:h-8" onClick={() => takeOther(note.id)}>
              Take the other version
            </Button>
          </div>
        </div>
      )}

      {mode === "write" ? (
        <WritingArea body={body} onChange={(next) => editNote(note.id, note, { body: next })} />
      ) : body.trim() ? (
        <NoteText body={body} onToggleTask={tickTask} />
      ) : (
        <p className="text-muted-foreground">Nothing written yet.</p>
      )}
    </article>
  );
}
