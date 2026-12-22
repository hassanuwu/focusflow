/** Two currents meeting in one line: lavender for the plan, mint for what got done. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="2.6" strokeLinecap="round" className={className} aria-hidden>
      <path d="M3 8c5 0 6 4 10 4h8" stroke="#b5a9fb" />
      <path d="M3 16c5 0 6-4 10-4" stroke="#7fdcb8" />
    </svg>
  );
}
