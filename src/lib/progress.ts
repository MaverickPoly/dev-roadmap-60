import { N, TASKS } from "../data";
import type { AppState } from "./store";
import { dateKey, dayIndexOf } from "./dates";

export interface DayProgress {
  done: number;
  total: number;
  frac: number;
  complete: boolean;
}

export function dayProgress(s: AppState, n: number): DayProgress {
  const ts = TASKS[n - 1];
  const done = ts.filter((t) => s.checks[t.id]).length;
  return { done, total: ts.length, frac: done / ts.length, complete: done === ts.length };
}

export function allProgress(s: AppState) {
  let done = 0, total = 0, days = 0;
  for (let n = 1; n <= N; n++) {
    const p = dayProgress(s, n);
    done += p.done;
    total += p.total;
    if (p.complete) days++;
  }
  return { done, total, days };
}

export const minutesOf = (s: AppState, n: number) =>
  Object.values(s.time[n] ?? {}).reduce((a, m) => a + (m || 0), 0);

export function totalMinutes(s: AppState) {
  let m = 0;
  for (let n = 1; n <= N; n++) m += minutesOf(s, n);
  return m;
}

export const hrs = (min: number) => (min / 60).toFixed(1);

/** Consecutive active days ending today (or yesterday if today has no activity yet). */
export function streak(s: AppState, now = new Date()) {
  const d = new Date(now);
  let c = 0;
  if (!s.active[dateKey(d)]) d.setDate(d.getDate() - 1);
  while (s.active[dateKey(d)]) {
    c++;
    d.setDate(d.getDate() - 1);
  }
  return c;
}

export type CurrentDay = { raw: number; n: number; state: "before" | "live" | "after" };

export function currentDay(s: AppState, now = new Date()): CurrentDay {
  const raw = dayIndexOf(s.start, now);
  return { raw, n: Math.min(N, Math.max(1, raw)), state: raw < 1 ? "before" : raw > N ? "after" : "live" };
}
