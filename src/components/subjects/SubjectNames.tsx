import Link from "next/link";

export type SubjectName = { id: string; name: string; exam: string | null; work: string };

/** The names, one under the other. The one you reach comes forward and says what is coming, the others step back. */
export function SubjectNames({ subjects }: { subjects: SubjectName[] }) {
  return (
    <ul className="group/names">
      {subjects.map(({ id, name, exam, work }) => (
        <li key={id} data-clear="frost">
          <Link
            href={`/subjects/${id}`}
            className="group/name flex items-baseline gap-x-8 max-md:flex-wrap rounded-2xl py-2 outline-none transition-opacity duration-300 [@media(hover:hover)]:group-has-[a:hover]/names:opacity-30 group-has-[a:focus-visible]/names:opacity-30 hover:opacity-100! focus-visible:opacity-100! focus-visible:ring-2 focus-visible:ring-ring md:py-1"
          >
            <span className="min-w-0 text-[clamp(2.75rem,8.5vw,5.5rem)] leading-[1.08] font-extralight tracking-[-0.045em] break-words transition-transform duration-500 ease-out motion-safe:group-hover/name:translate-x-4 motion-safe:group-focus-visible/name:translate-x-4">
              {name}
            </span>
            {/* A finger cannot hover, so on a phone this is always there. On wide screens it takes no height, so the names keep their distance. */}
            <span className="grid text-muted-foreground transition duration-300 max-md:mt-1 max-md:w-full md:h-0 md:min-w-48 md:shrink-[99] md:-translate-x-2 md:opacity-0 md:group-hover/name:translate-x-0 md:group-hover/name:opacity-100 md:group-focus-visible/name:translate-x-0 md:group-focus-visible/name:opacity-100">
              {exam && <span className="text-foreground">{exam}</span>}
              <span>{work}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
