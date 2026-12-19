import { TASKS } from "../data";
import { dateKey } from "./dates";
import { update } from "./store";

const today = () => dateKey(new Date());

export function setTask(id: string, on: boolean) {
  update((s) => {
    if (on) {
      s.checks[id] = today();
      s.active[today()] = true;
    } else delete s.checks[id];
  });
}

export function completeDay(n: number, on: boolean) {
  update((s) => {
    for (const t of TASKS[n - 1]) {
      if (on) s.checks[t.id] = s.checks[t.id] || today();
      else delete s.checks[t.id];
    }
    if (on) s.active[today()] = true;
  });
}

export function addMinutes(n: number, type: string, m: number) {
  update((s) => {
    s.time[n] = s.time[n] ?? {};
    s.time[n][type] = Math.max(0, (s.time[n][type] || 0) + m);
    if (m > 0) s.active[today()] = true;
  });
}

/** Toggle a dated check in one of the checklist maps (setup, gates, flag). */
export function setCheck(map: "setup" | "gates" | "flag", key: string, on: boolean) {
  update((s) => {
    if (on) {
      s[map][key] = today();
      s.active[today()] = true;
    } else delete s[map][key];
  });
}

export function setUsed(id: string, on: boolean) {
  update((s) => {
    if (on) s.used[id] = 1;
    else delete s.used[id];
  });
}
