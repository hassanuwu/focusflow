"use client";
import { continueList, toggleMark, type TextEdit } from "@/lib/markdown-edit";

/** execCommand is the only way to change a text field that Ctrl+Z can still undo. */
function applyEdit(field: HTMLTextAreaElement, edit: TextEdit) {
  field.setSelectionRange(edit.from, edit.to);
  document.execCommand(edit.insert ? "insertText" : "delete", false, edit.insert);
  field.setSelectionRange(...edit.select);
}

function onKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
  const field = event.currentTarget;
  const { value, selectionStart: start, selectionEnd: end } = field;
  const key = event.key.toLowerCase();
  let edit: TextEdit | null = null;

  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && (key === "b" || key === "i")) {
    edit = toggleMark(value, start, end, key === "b" ? "**" : "_");
  } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && start === end) {
    edit = continueList(value, start);
  }
  if (!edit) return;
  event.preventDefault();
  applyEdit(field, edit);
}

export function WritingArea({ ref, body, onChange }: { ref: React.Ref<HTMLTextAreaElement>; body: string; onChange: (body: string) => void }) {
  return (
    <textarea
      ref={ref}
      value={body}
      aria-label="Note"
      placeholder={"Start writing.\n\n# Heading\n- List\n- [ ] Task\n**Bold** with Ctrl+B, _italic_ with Ctrl+I"}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      className="block field-sizing-content min-h-[45dvh] w-full resize-none bg-transparent text-[1.0625rem] leading-[1.875rem] outline-none placeholder:text-muted-foreground"
    />
  );
}
