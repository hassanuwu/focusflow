/** What a list says when it has nothing: what belongs here, and the button to add it. */
export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-1 py-10">
      <p className="font-medium">{title}</p>
      <p className="max-w-prose text-sm text-muted-foreground">{text}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}
