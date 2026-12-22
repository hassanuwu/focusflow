/** The numbers behind a chart. The first column names the row, the others line up on the right. */
export function DataTable({
  caption, head, rows, lastIsText = false,
}: {
  caption: string;
  head: string[];
  rows: (string | number)[][];
  lastIsText?: boolean;
}) {
  const align = (column: number) => (column === 0 ? "pr-3 text-left whitespace-nowrap" : lastIsText && column === head.length - 1 ? "pl-5 text-left md:pl-8" : "pl-3 text-right whitespace-nowrap");
  return (
    <div className="max-h-96 overflow-auto rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-background text-muted-foreground">
          <tr>
            {head.map((name, i) => (
              <th key={name} scope="col" className={`py-2 font-normal ${align(i)}`}>{name}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y border-t tabular-nums">
          {rows.map(([name, ...values]) => (
            <tr key={name}>
              <th scope="row" className={`py-2 font-normal ${align(0)}`}>{name}</th>
              {values.map((value, i) => <td key={i} className={`py-2 ${align(i + 1)}`}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
