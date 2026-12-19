import { describe, expect, it } from "vitest";
import { TASKS } from "../data";
import { dayIndexOf, dayDate, fmtDate } from "../lib/dates";
import { allProgress, currentDay, dayProgress, streak } from "../lib/progress";
import { blank } from "../lib/store";

describe("dates", () => {
  it("Day 1 is Mon 21 Dec 2026 and Day 60 is Thu 18 Feb 2027", () => {
    expect(fmtDate(dayDate("2026-12-21", 1))).toBe("Mon 21 Dec");
    expect(fmtDate(dayDate("2026-12-21", 60))).toBe("Thu 18 Feb");
    expect(dayIndexOf("2026-12-21", new Date(2027, 1, 18))).toBe(60);
  });
});

describe("progress", () => {
  it("counts ticked tasks per day", () => {
    const s = blank();
    expect(dayProgress(s, 3)).toMatchObject({ done: 0, complete: false });
    TASKS[2].forEach((t) => (s.checks[t.id] = "2026-12-23"));
    expect(dayProgress(s, 3)).toMatchObject({ done: TASKS[2].length, complete: true, frac: 1 });
    expect(allProgress(s).days).toBe(1);
  });

  it("computes streak ending today or yesterday", () => {
    const s = blank();
    s.active["2026-12-20"] = true;
    s.active["2026-12-19"] = true;
    expect(streak(s, new Date(2026, 11, 21))).toBe(2);
    s.active["2026-12-21"] = true;
    expect(streak(s, new Date(2026, 11, 21))).toBe(3);
    expect(streak(s, new Date(2026, 11, 25))).toBe(0);
  });

  it("classifies before, live and after", () => {
    const s = blank();
    expect(currentDay(s, new Date(2026, 11, 19)).state).toBe("before");
    expect(currentDay(s, new Date(2026, 11, 21)).state).toBe("live");
    expect(currentDay(s, new Date(2027, 2, 1))).toMatchObject({ state: "after", n: 60 });
  });
});
