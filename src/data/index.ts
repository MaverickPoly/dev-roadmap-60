import * as p1 from "./phase1";
import * as p2 from "./phase2";
import type { Resource, ScoreRow, Task } from "./types";

export * from "./types";
export { START_DEFAULT, SETUP, FLAGSHIP, RULES, SCHEDULE, AGENT_SEC, REVIEW_QS, FLAGSHIP_OPTIONS } from "./phase1";
export { PHASES, SETUP2, PRODUCT2, PHASE2_NOTES } from "./phase2";

export const WEEKS = [...p1.WEEKS1, ...p2.WEEKS2];
export const AREAS = [...p1.AREAS1, ...p2.AREAS2];
export const RES: Record<string, Resource> = { ...p1.RES1, ...p2.RES2 };
export const DAYS = [...p1.DAYS1, ...p2.DAYS2];
export const GATES = [...p1.GATES1, ...p2.GATES2];
export const SCORE: ScoreRow[] = [
  ...p1.SCORE1.map((s) => ({ ...s, t60: p2.T60[s.k] })),
  ...p2.SCORE2,
];
export const N = DAYS.length;

/** Task ids are built from the day number + position, so keep the order of
 *  learn/build items stable or saved ticks will shift. */
export const TASKS: Task[][] = DAYS.map((d) => {
  const n = d.n;
  return [
    ...d.learn.map((text, i): Task => ({ id: `d${n}l${i}`, type: "learn", text })),
    { id: `d${n}h`, type: "hand", text: d.drill },
    ...d.build.map((text, i): Task => ({ id: `d${n}b${i}`, type: "build", text })),
    { id: `d${n}v`, type: "verify", text: d.done },
    { id: `d${n}r0`, type: "review", text: "Read every diff you accepted today" },
    { id: `d${n}r1`, type: "review", text: "Write today's dev-log entry (Log tab)" },
    { id: `d${n}r2`, type: "review", text: "Commit and push to your public repo" },
  ];
});
