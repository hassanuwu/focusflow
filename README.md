<div align="center">

# FocusFlow

**Study smarter. Stay focused. Get things done.**

You sit by a window at night. Start studying and it starts to rain.<br>
The frosted glass clears from the bottom up until your time is over.

<img src="docs/images/session.webp" width="100%" alt="A 25 minute focus session in a few seconds: rain runs down frosted glass that slowly clears until the city behind it is visible">

<sub>A 25 minute session, sped up</sub>

</div>

<br>

FocusFlow is a study space for students: assignments, classes, a focus timer, habits, notes and a clear look at where the hours went. One rule runs through all of it:

> **Frosted means not done yet. Clear or white means done.**

No sidebar, no second color, no gradients. One main thing per screen.

<br>

## Sit down and start

Today shows the one task that matters now and a Start button. The strip of glass below is your day: what is over is clear, what is ahead is frosted. The city at the bottom shows how much of today's goal is done.

<img src="docs/images/today.webp" width="100%" alt="Today: the next task in large letters, a Start button and the day as a strip of glass">

## See what you did

Your days are glass tubes that fill with light. The ones that reached your goal are full white. Point at one and it lifts out of the row and tells you its time.

<img src="docs/images/analytics.webp" width="100%" alt="Focus time per day as a row of glass tubes filled to different heights">

Your best hours are a wall of windows, lit where you focus most.

<img src="docs/images/hours.webp" width="100%" alt="A wall of small windows, one per weekday and hour, brighter where more focus time was spent">

## Everything else, just as quiet

<table>
  <tr>
    <td width="50%"><img src="docs/images/tasks.webp" alt="Tasks as large light lines under Today, This week and Later"></td>
    <td width="50%"><img src="docs/images/planner.webp" alt="The week as seven dark columns with today lit"></td>
  </tr>
  <tr>
    <td><b>Tasks</b><br>Tick one: its pane is wiped white, the line lifts away, the list closes.</td>
    <td><b>Planner</b><br>Click the night to plan study time. Drag it like a piece of glass.</td>
  </tr>
  <tr>
    <td><img src="docs/images/habits.webp" alt="Habits with window panes, one of them lit, and the days in a row"></td>
    <td><img src="docs/images/note.webp" alt="A note on a tall sheet of dark glass"></td>
  </tr>
  <tr>
    <td><b>Habits</b><br>A streak only breaks on a day you planned.</td>
    <td><b>Notes</b><br>Markdown that saves while you type. The buttons leave while you write.</td>
  </tr>
</table>

<div align="center">
<br>
<img src="docs/images/phone-focus.webp" width="24%" alt="A focus session on a phone">
<img src="docs/images/phone-today.webp" width="24%" alt="Today on a phone">
<img src="docs/images/phone-tasks.webp" width="24%" alt="Tasks on a phone">
<img src="docs/images/phone-analytics.webp" width="24%" alt="Focus time on a phone">
</div>

<br>

## What it can do

| | |
|---|---|
| **Study plan** | Say how much time you have. It fills the free gaps in your day with the most urgent work and gives the reason for each block. |
| **Focus timer** | Survives reloads and page changes, and saves each session once, even with two tabs open. |
| **Focus score** | 0 to 100 for the day, from focus time and finished work. Shown as a building with its lights on. |
| **Quick capture** | Press <kbd>C</kbd> anywhere and type `Lab report friday #biology !high 45m`. |
| **Timetable** | Weekly classes, printable in black on white. |
| **Exams** | How many days are left until each one. |
| **Rain sound** | Made in the browser while you focus. Off until you turn it on. |
| **Your data** | Download everything as one file, or clear it. |

<details>
<summary><b>What quick capture understands</b></summary>

<br>

Words can come in any order. What it understands leaves the title.

| Type | For |
|---|---|
| `today`, `tomorrow`, `friday` | The due day. A weekday means the next one that comes up, so `friday` on a Friday is a week from now. |
| `#biology` | The subject. The start of the name is enough, and `#computersc` finds Computer Science. |
| `!low`, `!medium`, `!high` | The priority. Medium if you leave it out. |
| `45m`, `45min`, `2h` | How long it takes, up to 10 hours. 30 minutes if you leave it out. |

</details>

## Run it

You need [Node.js 24](https://nodejs.org). The PostgreSQL database comes with the project.

```bash
git clone https://github.com/hassanuwu/focusflow.git
cd focusflow
npm install
cp .env.example .env
npm run db
```

Leave that open. In a second terminal:

```bash
npm run db:deploy
npm run dev
```

Open http://localhost:3000 and choose **Try it with a sample term**.

## How it is built

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL, Prisma, GSAP and WebGL.

- **The window is drawn live.** No photo, no video, no 3D library. [`src/components/window`](src/components/window) paints a city, blurs a copy for the frost, simulates the drops, and a small shader bends the lights inside each one. It stops when the tab is hidden and slows itself down on weak devices.
- **The graphs are plain HTML and GSAP.** They work with the arrow keys, and each one has a table view.
- **No accounts.** Each browser gets a private workspace, opened by a random key in a cookie. Clearing cookies loses it, so Settings can download everything.
- **Days are text, times are minutes.** "Due Friday" has no time zone, so Friday stays Friday everywhere.
- **The timer stores when it ends, not how long is left.** That keeps it right in background tabs and after a reload.

The design and code rules are in [`docs/GUIDE.md`](docs/GUIDE.md).

<details>
<summary><b>Tests and measurements</b></summary>

<br>

```bash
npm test            # logic
npm run typecheck
npm run lint
npm run test:e2e    # browser, needs npm run db and: npx playwright install chromium
```

| | |
|---|---|
| Unit tests | 203 |
| Browser tests | 87, each in its own workspace |
| Accessibility | Every main page checked with axe (WCAG 2.1 A and AA) |
| Reduced motion | Supported: the rain stands still and nothing slides |

Lighthouse on a simulated phone, production build on a local computer, December 2026:

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Welcome | 91 | 100 | 100 | 100 |
| Today | 88 | 100 | 100 | 100 |
| Focus | 88 | 100 | 100 | 100 |
| Analytics | 78 | 100 | 100 | 100 |

`docs/ci/check.yml` runs the checks on GitHub once it is moved to `.github/workflows/`.

</details>
