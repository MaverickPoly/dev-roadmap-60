# 60-day dev roadmap tracker

A day-by-day tracker for a 60-day plan to become a professional developer in the AI era: tasks, focus timer, resources, dev log, weekly gates and a Day 0 / 30 / 60 scorecard.

**Stack:** Vite, React 19, TypeScript, React Router 6, Vitest + Testing Library. No backend: progress is saved in `localStorage`.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + UI tests
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
```

## Project layout

```
src/
  data/            Roadmap content (typed). phase1.ts = Days 1-30, phase2.ts = Days 31-60,
                   index.ts merges them and derives the per-day task lists.
  lib/             Non-UI logic
    store.ts         App state: one external store (useSyncExternalStore) saved to localStorage
    actions.ts       Ticking tasks, completing a day, logging minutes
    progress.ts      Pure progress / streak / current-day calculations
    timer.ts         Focus-timer store
    dates.ts         Date helpers
  components/      Shared UI (TaskCard, TimerCard, Strip, Header, ...)
  views/           One file per page: Today, Day, Plan, Resources, Log, Checkpoints, Playbook
  hooks/           useHotkeys
  test/            Vitest tests
```

## Editing the plan

- Change days, resources, gates etc. in `src/data/phase1.ts` and `src/data/phase2.ts`.
- Task ids are `d<day><type><index>` (for example `d12b1`). **Do not reorder the `learn` or `build` arrays of a day after you start**, or saved ticks will move to the wrong tasks. Append instead.
- The start date defaults to `2026-12-21` (`START_DEFAULT`). You can also change it in the app under Log > Data and settings.
- `npm test` checks that days are contiguous, every resource id exists and task ids are unique.

## Your data

Everything lives in this browser's `localStorage` (keys `devroadmap.*`). It is per browser and per domain, so a new URL starts empty. Use **Log > Backup JSON** to export and **Paste to restore** to import. The storage key is the same as the earlier single-file version, so progress from it loads automatically on the same origin.

## Keyboard shortcuts

`t` today · `← →` previous / next day · `/` search · `1-6` switch tabs

## Deploy

See [GUIDE-github-vercel.md](./GUIDE-github-vercel.md). It is a plain Vite SPA, `vercel.json` rewrites all paths to `index.html`.
