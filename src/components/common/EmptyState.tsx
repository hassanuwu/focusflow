/** What a page says when it has nothing yet: what belongs here, and the button to add it. */
export function EmptyState({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="py-10">
      <p className="text-4xl leading-tight font-extralight tracking-[-0.035em] text-balance md:text-5xl">{title}</p>
      <p className="mt-3 max-w-[44ch] text-pretty text-muted-foreground">{text}</p>
      {children && <div className="mt-7">{children}</div>}
    </div>
  );
}
