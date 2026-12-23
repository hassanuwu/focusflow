# FocusFlow

**Study smarter. Stay focused. Get things done.**

A quiet place for students to plan, focus and see what they got done. You sit by a window at night. Start studying and it starts to rain, and the frosted glass clears from the bottom up until the time is over.

![A focus session: the frost has cleared over half of the city](docs/images/focus.png)

**Frosted means not done yet. Clear or white means done.** That one rule runs through the whole app: the timer, tasks, habits, the planner and the graphs. There is no second color.

## What it does

| Page | Route | What you do there |
|---|---|---|
| Today | `/dashboard` | Start the next task with one press. Below it: your day, a study plan, your focus score and the next exam |
| Tasks | `/tasks` | Add, edit, search and filter assignments, grouped by when they are due |
| Focus | `/focus` | Run focus sessions with breaks. The timer survives reloads and page changes |
| Planner | `/planner` | Click the night to plan study time, drag it anywhere, or print your timetable |
| Subjects | `/subjects` | See one class at a time: its tasks, exams, class times and notes |
| Habits | `/habits` | Tick daily habits and keep streaks on the days you chose |
| Notes | `/notes` | Write markdown notes that save while you type |
| Analytics | `/analytics` | See your hours as glass tubes, your best times as lit windows |
| Settings | `/settings` | Set study hours, the timer and the sound of rain, or download all your data |

**Study plan.** Tell it how much time you have. It fills the free gaps in your day with the most urgent work, in blocks of at most 50 minutes with rests between, and gives the reason for each one.

**Focus score.** 0 to 100 for the day: 60 points for focus time against your goal, 40 for finishing what was due. The page shows where the points come from.

**Quick capture.** Press <kbd>C</kbd> on any page and type one line, such as `Lab report friday #biology !high 45m`.

**Exam countdown.** Days left until each exam, and how much study time you have planned for it.

## Screens

| Today | Analytics |
|---|---|
| ![The next task, one Start button and the day as a strip of glass](docs/images/dashboard.png) | ![Focus time per day as glass tubes that fill with light](docs/images/analytics.png) |
| **Best hours** | **Planner** |
| ![A wall of windows, lit where you focus most](docs/images/hours.png) | ![The week as seven dark columns](docs/images/planner.png) |
| **Tasks** | **Notes** |
| ![Tasks as large light lines](docs/images/tasks.png) | ![A note on a sheet of dark glass](docs/images/notes.png) |

<p>
  <img src="docs/images/phone-focus.png" width="240" alt="A focus session on a phone">
  <img src="docs/images/phone-today.png" width="240" alt="Today on a phone">
  <img src="docs/images/phone-tasks.png" width="240" alt="Tasks on a phone">
</p>

## Run it

You need [Node.js 24](https://nodejs.org). The database is a real PostgreSQL that comes with the project, so there is nothing else to install.

```bash
git clone https://github.com/hassanuwu/focusflow.git
cd focusflow
npm install
cp .env.example .env
```

Start the database and leave it running:

```bash
npm run db
```

In a second terminal, create the tables and start the app:

```bash
npm run db:deploy
npm run dev
```

Open http://localhost:3000 and choose **Try it with a sample term**.

## How it is built

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, PostgreSQL, Prisma, GSAP and WebGL.

```
prisma/schema.prisma   the data model
src/app/(app)/         one folder per page
src/components/        one folder per feature, ui/ is shadcn/ui
src/lib/               logic without a database: study plan, focus score, streaks, timer
src/server/            reading and saving data
tests/unit, tests/e2e  logic tests and browser tests
docs/GUIDE.md          design and code rules
```

A few decisions worth knowing:

- **No accounts.** Each browser gets a private workspace, and a random key in a cookie opens it. Clearing cookies loses the workspace, so Settings can download everything. Adding a login means changing `src/server/user.ts`.
- **Days are text, times are minutes.** "Due Friday" has no time zone. Storing `2026-12-25` instead of a moment in time keeps Friday on Friday everywhere.
- **The timer stores when it ends, not how long is left.** That keeps it right in background tabs and after a reload.
- **The window is drawn live, without a photo or a 3D library.** `src/components/window` paints a city, blurs a copy for the frost, simulates the drops and lets a small WebGL shader bend the lights inside each one. It draws at most 30 pictures a second, stops when the tab is hidden and slows down by itself on weak devices.
- **The graphs are plain HTML and GSAP.** Each has a table view and works with the arrow keys.
- **Motion shows what changed.** A list closing its gap, a bar filling. It turns off when the system asks for less motion.

## Checks

```bash
npm test            # logic
npm run typecheck
npm run lint
npm run test:e2e    # browser, needs npm run db and: npx playwright install chromium
```

| | |
|---|---|
| Unit tests | 189 |
| Browser tests | 73, each in its own workspace |
| Accessibility | Every page checked with axe (WCAG 2.1 A and AA), light and dark |

Lighthouse on a simulated phone, production build on a local computer, December 2026:

| Page | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| Welcome | 98 | 100 | 100 | 100 |
| Today | 94 | 100 | 100 | 100 |
| Planner | 93 | 100 | 100 | 100 |
| Analytics | 96 | 100 | 100 | 100 |

`docs/ci/check.yml` runs these checks on GitHub once it is moved to `.github/workflows/`.
