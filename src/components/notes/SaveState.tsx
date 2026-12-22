import type { LiveDraft } from "./drafts";

const quiet = { unsaved: "Saving", saving: "Saving", saved: "Saved" };

export function SaveState({ draft, onRetry }: { draft: LiveDraft | undefined; onRetry: () => void }) {
  if (!draft || draft.state === "conflict") return null;
  if (draft.state === "gone") return <span role="status">This note was deleted in another tab</span>;
  if (draft.state === "failed") {
    return (
      <span role="status" className="text-destructive">
        {draft.problem ? `Not saved. ${draft.problem}. ` : "Not saved. "}
        <button type="button" onClick={onRetry} className="min-h-10 rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          Try again
        </button>
      </span>
    );
  }
  return <span role="status">{quiet[draft.state]}</span>;
}
