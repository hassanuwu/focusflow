"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CORNER_LINKS } from "./links";

/** The name in the corner, with the two pages you rarely need beside it. */
export function Corner() {
  const pathname = usePathname();
  return (
    <header className="quiet absolute inset-x-0 top-0 z-20 hidden items-center gap-6 px-8 pt-6 text-sm md:flex">
      <Link href="/dashboard" className="rounded-md font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">FocusFlow</Link>
      <nav aria-label="More pages" className="ml-auto flex gap-6">
        {CORNER_LINKS.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname.startsWith(href) ? "page" : undefined}
            className="rounded-md py-1 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:text-foreground"
          >
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
