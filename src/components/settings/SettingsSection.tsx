/** One group of settings: what it is on the left, the fields on the right. */
export function SettingsSection({ title, text, children }: { title: string; text?: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-x-10 gap-y-5 py-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <h2 className="font-medium">{title}</h2>
        {text && <p className="mt-1 text-sm text-pretty text-muted-foreground">{text}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
