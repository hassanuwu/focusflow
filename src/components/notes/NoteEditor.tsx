"use client";
import { useCallback, useEffect, useId, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { SubjectSelect, type SubjectOption } from "@/components/common/SubjectSelect";
import { Button } from "@/components/ui/button";
import { useGSAP } from "@/lib/gsap";
import { toggleTask } from "@/lib/markdown-edit";
import type { NoteVersion } from "@/lib/note-draft";
import { cn } from "@/lib/utils";
import { setNotePinned, setNoteSubject } from "@/server/notes";
import { DeleteNote } from "./DeleteNote";
import { editNote, flushNote, getDraft, keepMine, newest, subscribe, takeOther } from "./drafts";
import { NoteText } from "./NoteText";
import { SaveState } from "./SaveState";
import { landTitle, leaveTitle } from "./titleFlight";
import { AROUND_TEXT, useStill } from "./useStill";
import { WritingArea } from "./WritingArea";

type OpenNote = NoteVersion & { id: string; pinned: boolean; subjectId: string | null };

const word = "h-11 rounded-md px-2.5 text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
const bigTitle = "block w-full bg-transparent text-[clamp(2.125rem,6vw,3.75rem)] leading-[1.08] font-extralight tracking-[-0.035em] break-words outline-none";

export function NoteEditor({ note, subjects, query }: { note: OpenNote; subjects: SubjectOption[]; query: string }) {
  const subjectField = useId();
  const draft = useSyncExternalStore(subscribe, () => getDraft(note.id), () => undefined);
  const { title, body } = newest(note, draft);
  const [mode, setMode] = useState<"read" | "write">(note.title || note.body ? "read" : "write");
  const [, startSaving] = useTransition();
  const [pinned, showPinned] = useOptimistic(note.pinned);
  const [subjectId, showSubject] = useOptimistic(note.subjectId);
  const titleBox = useRef<HTMLDivElement>(null);
  const writing = useRef<HTMLTextAreaElement>(null);
  useStill();

  // Leaving this note, or the page, saves what was typed last.
  useEffect(() => () => void flushNote(note.id), [note.id]);

  useGSAP(() => {
    const box = titleBox.current!;
    if (landTitle(note.id, box)) window.scrollTo(0, 0);
    return () => leaveTitle(note.id, box);
  });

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
    <article>
      <div className={cn("-mr-2.5 flex justify-end", AROUND_TEXT)}>
        <button type="button" onClick={() => setMode(mode === "read" ? "write" : "read")} className={word}>
          {mode === "read" ? "Write" : "Read"}
        </button>
        <button type="button" aria-label={pinned ? "Unpin note" : "Pin note"} onClick={pin} className={word}>
          {pinned ? "Unpin" : "Pin"}
        </button>
        <DeleteNote id={note.id} title={title} query={query} className={word} />
      </div>

      <div ref={titleBox} className="mt-10 text-[clamp(2.125rem,6vw,3.75rem)] md:mt-14">
        {mode === "read" ? (
          <h2 data-open-title tabIndex={-1} className={bigTitle}>
            {title || "Untitled"}
          </h2>
        ) : (
          // Grows over several lines, but a title never holds a line break.
          <textarea
            data-open-title
            rows={1}
            value={title}
            maxLength={160}
            autoFocus={!note.title && !note.body}
            aria-label="Title"
            placeholder="Title"
            onChange={(event) => editNote(note.id, note, { title: event.target.value.replace(/\s*\n\s*/g, " ") })}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              writing.current?.focus();
            }}
            className={cn(bigTitle, "field-sizing-content resize-none text-balance placeholder:text-muted-foreground")}
          />
        )}
      </div>

      <div className="mt-1 mb-6 flex min-h-10 flex-wrap items-center gap-x-4 text-[0.8125rem] text-muted-foreground md:mt-2 md:mb-8">
        <div
          className={cn(
            "-ml-2 [&>button]:h-10 [&>button]:w-auto [&>button]:border-transparent [&>button]:px-2 [&>button]:text-[0.8125rem] [&>button]:hover:text-foreground dark:[&>button]:bg-transparent dark:[&>button]:hover:bg-transparent [&_svg]:hidden",
            AROUND_TEXT,
          )}
        >
          <label htmlFor={subjectField} className="sr-only">
            Subject
          </label>
          <SubjectSelect id={subjectField} subjects={subjects} value={subjectId} onChange={chooseSubject} />
        </div>
        <div className="ml-auto text-right xl:fixed xl:right-8 xl:bottom-8 xl:max-w-60">
          <SaveState draft={draft} onRetry={() => void flushNote(note.id)} />
        </div>
      </div>

      {draft?.state === "conflict" && (
        <div role="alert" className="mb-10">
          <p>This note was also changed in another tab. Keep the text you see here, or take the other version?</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button className="h-11 rounded-full px-5" onClick={() => keepMine(note.id)}>
              Keep this text
            </Button>
            <Button variant="ghost" className="h-11 rounded-full px-5" onClick={() => takeOther(note.id)}>
              Take the other version
            </Button>
          </div>
        </div>
      )}

      <div className="animate-in fade-in-0 blur-in-8 slide-in-from-bottom-4 fill-mode-backwards delay-200 duration-700 ease-out motion-reduce:animate-none">
        {mode === "write" ? (
          <WritingArea ref={writing} body={body} onChange={(next) => editNote(note.id, note, { body: next })} />
        ) : body.trim() ? (
          <NoteText body={body} onToggleTask={tickTask} />
        ) : (
          <p className="text-muted-foreground">Nothing written yet.</p>
        )}
      </div>
    </article>
  );
}
