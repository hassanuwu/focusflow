# How FocusFlow is built

## The idea
You sit at a desk by a window at night. The window (`src/components/window`) is behind every page: a dark city, seen through wet, frosted glass. **Frosted means not done yet. Clear or white means done.** Start a focus session and it rains, and the frost clears from the bottom up until the time is over.

## Look
- Black, white, glass. No second color, no color per subject: subjects are known by name. Red (`text-destructive`) only for deleting and errors.
- **No gradients**, no glow, no colored shadows.
- Glass is the `glass` class. At most two sheets on a screen, only for things that float or belong together. Everything else is text straight on the window. No cards, no card grids.
- `bg-pane` (pale glass) is something not done. `bg-foreground` (white) is done. White is also the one main button, as a pill (`rounded-full`).
- Geist. Big things are huge and thin (`font-extralight`, tight tracking), the rest is 16px regular. Three sizes on a page at most. Sentence case. `tabular-nums` for numbers.
- **Take things away.** One main thing per screen. Extra facts show on hover, tap, focus or in the dialog, not all at once. If a line of text repeats what is already visible, delete it. Dividers only where a list needs them.
- It must feel like a quiet room, not an office tool: no toolbars, tables, badges, stat boxes, legends, icons for decoration, small labels above headings, exclamation marks, or filler sentences.
- Words: plain and short. Buttons say what they do. Errors say what to do next.

## Motion (GSAP)
- Import from `@/lib/gsap` only. Every page has one movement you notice and that means something: a pane clearing, windows lighting up, a list closing its gap, a chart growing. 0.4 to 1.4 seconds for that one, 150 to 300 ms for feedback.
- Numbers that change use `components/common/Digits`.
- Pressable things react: a small scale on hover and press.
- Always inside `gsap.matchMedia().add(MOTION_OK, ...)` or behind `window.matchMedia(MOTION_OK).matches`. Without motion the final state shows at once.

## Charts
- They look like the window: glass tubes that fill, panes that light up. White on pale glass. No axes, grid lines, legends or tooltips in boxes full of rows.
- The sentence above says the answer. Exact values show for the mark you hover, tap or reach with the arrow keys. A small "Show as table" stays for people who need it.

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
- Text contrast 4.5:1. The window behind stays darker than #404040 outside Focus.
