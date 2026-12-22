# How FocusFlow is built

## Look
- One idea: **your day is one line**. Lavender is planned work and the main action. Mint is finished work. Nothing else gets those colors.
- Deep navy sidebar and focus screen in both modes, soft white pages, white surfaces. Dark mode comes from the same variables in `globals.css`.
- Geist only. Weights 400 and 500. Sentence case. Numbers that change or line up use `tabular-nums`.
- Structure comes from spacing and thin lines (`divide-y`, `border-t`). A card (`rounded-xl border bg-card`) is only for something that is truly one object.
- Every page has its own layout that fits its job. No repeated card grid.
- Never: rows of stat cards, icons in tinted squares, gradient text, glass, glows, colored left borders, uppercase spaced-out labels, small label above a heading, emoji, badges for everything, decorative icons, exclamation marks, filler sentences under headings, dashes used as punctuation in text.
- Words: plain and short, as a person would say them. Buttons say what they do ("Add habit"). Errors say what to do next.
- A subject color always sits next to the subject name.

## Motion (GSAP)
- Import `gsap`, `useGSAP`, `Flip`, `MOTION_OK` from `@/lib/gsap`, nowhere else.
- Motion shows what changed: a ticked task, a filling bar, a list closing a gap (`Flip`). 150 to 450 ms. No page-wide entrance animations: the page is readable at once.
- Always inside `gsap.matchMedia().add(MOTION_OK, ...)` or behind `window.matchMedia(MOTION_OK).matches`.

## Code
- Pages are server components. They call `getToday()` (gives `user`, `day`, `minute`), read with `db`, and pass plain data to client components.
- Every query filters by `userId`. Never send `user.id` or `user.sessionToken` to the browser: select the fields you need.
- Every change is a server action in `src/server/<thing>.ts` using `change(schema, input, save)`. See `tasks.ts`. Check foreign ids with `assertOwnSubject` / `assertOwnTask`. The page refreshes by itself afterwards.
- Client: `useTransition` around the action, `toast.error(result.error)` when `ok` is false, `useOptimistic` for ticks.
- Days are `"YYYY-MM-DD"` strings, times are minutes after midnight. Use `src/lib/days.ts`. Never `new Date()` for "today".
- Logic worth testing is a pure function in `src/lib` with a test in `tests/unit`.
- One responsibility per file. No fallbacks, no unused options, comments only for a reason that is not visible.
- Deleting something with data under it asks first (`AlertDialog`).

## Must work
- 375px wide without sideways scrolling, touch targets at least 40px, keyboard only, visible focus, labels on every field.
- Text contrast 4.5:1 in light and dark.
