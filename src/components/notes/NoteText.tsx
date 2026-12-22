"use client";
import { createContext, memo, useContext } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import "./note-text.css";

const TaskContext = createContext<{ itemStart: number; toggle: (itemStart: number) => void } | null>(null);
const ToggleContext = createContext<(itemStart: number) => void>(() => {});

function TaskBox({ checked }: { checked: boolean }) {
  const task = useContext(TaskContext);
  if (!task) throw new Error("A task box needs a list item around it");
  return <input type="checkbox" checked={checked} aria-label="Done" onChange={() => task.toggle(task.itemStart)} />;
}

function ListItem({ node, children, className }: React.ComponentProps<"li"> & { node?: { position?: { start: { offset?: number } } } }) {
  const toggle = useContext(ToggleContext);
  const itemStart = node?.position?.start.offset ?? 0;
  return (
    <li className={className}>
      <TaskContext value={{ itemStart, toggle }}>{children}</TaskContext>
    </li>
  );
}

// The note's own title is the h2 on this page, so headings inside it start one level lower.
const components: Components = {
  h1: ({ children }) => <h3 className="h1">{children}</h3>,
  h2: ({ children }) => <h4 className="h2">{children}</h4>,
  h3: ({ children }) => <h5 className="h3">{children}</h5>,
  h4: ({ children }) => <h6 className="h3">{children}</h6>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className="table-scroll">
      <table>{children}</table>
    </div>
  ),
  li: ListItem,
  input: ({ checked }) => <TaskBox checked={checked ?? false} />,
};

/** A note as a finished page. HTML in the note stays plain text. */
export const NoteText = memo(function NoteText({ body, onToggleTask }: { body: string; onToggleTask: (itemStart: number) => void }) {
  return (
    <div className="note-text">
      <ToggleContext value={onToggleTask}>
        <Markdown remarkPlugins={[remarkGfm]} components={components}>
          {body}
        </Markdown>
      </ToggleContext>
    </div>
  );
});
