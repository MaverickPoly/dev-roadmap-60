import { describe, expect, it } from "vitest";
import { AREAS, DAYS, GATES, N, RES, SCORE, TASKS, WEEKS } from "../data";

describe("roadmap data", () => {
  it("has 60 contiguous days", () => {
    expect(N).toBe(60);
    DAYS.forEach((d, i) => expect(d.n).toBe(i + 1));
  });

  it("weeks cover every day exactly once", () => {
    const covered = WEEKS.flatMap((w) => Array.from({ length: w.days[1] - w.days[0] + 1 }, (_, i) => w.days[0] + i));
    expect(covered).toEqual(DAYS.map((d) => d.n));
  });

  it("every day references existing resources, and every resource has a known area and https url", () => {
    for (const d of DAYS) for (const id of d.res) expect(RES[id], `day ${d.n} -> ${id}`).toBeDefined();
    for (const [id, r] of Object.entries(RES)) {
      expect(AREAS, id).toContain(r.a);
      expect(r.u, id).toMatch(/^https:\/\//);
    }
  });

  it("task ids are unique", () => {
    const ids = TASKS.flat().map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("has gates for each week group and a Day 60 target on every score row", () => {
    expect(GATES.map((g) => g.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    SCORE.forEach((r) => expect(r.t60, r.k).toBeTruthy());
  });
});
