"use client";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** One sheet of glass over the page. What you write in big letters says what it is, so the title is only read aloud. */
export function GlassDialog({ title, open, onOpenChange, className, children }: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={cn("glass! max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-3xl p-6 text-base duration-300 sm:max-w-xl sm:p-9 [&>[data-slot=dialog-close]]:top-4 [&>[data-slot=dialog-close]]:right-4 [&>[data-slot=dialog-close]]:size-10 [&>[data-slot=dialog-close]]:rounded-full", className)}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}

/** The one big line of a sheet. A long one goes on below, and Enter still sends it. */
export function BigLine({ className, ...props }: Omit<React.ComponentProps<"textarea">, "rows" | "onKeyDown" | "onInput">) {
  return (
    <textarea
      rows={1}
      autoFocus
      autoComplete="off"
      enterKeyHint="done"
      onKeyDown={(event) => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.currentTarget.form?.requestSubmit();
      }}
      // Pasted text can bring its own line breaks.
      onInput={(event) => {
        const field = event.currentTarget;
        if (field.value.includes("\n")) field.value = field.value.replace(/\s*\n\s*/g, " ");
      }}
      className={cn(
        "block field-sizing-content w-full resize-none border-b border-transparent bg-transparent pb-1.5 text-3xl leading-[1.15] font-extralight tracking-[-0.03em] outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-foreground/40 sm:text-4xl sm:leading-[1.15]",
        className,
      )}
      {...props}
    />
  );
}

/** A small answer on the sheet: no box, only a light when you reach it. */
export const PLAIN_FIELD =
  "min-h-11 min-w-0 rounded-xl border-0 bg-transparent px-3 text-base outline-none transition-colors hover:bg-white/8 focus-visible:bg-white/8 focus-visible:ring-2 focus-visible:ring-ring";

/** What the answer is about, and the answer. */
export function Answer({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start">
      <label htmlFor={htmlFor} className="py-2.5 text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
