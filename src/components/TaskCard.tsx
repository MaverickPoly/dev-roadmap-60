import { TASKS, type TaskType } from "../data";
import { completeDay, setTask } from "../lib/actions";
import { dayProgress } from "../lib/progress";
import { useAppState } from "../lib/store";
import { Bar, Badge, Rich } from "./ui";

const TYPES: Record<TaskType, { label: string; color: string }> = {
  learn: { label: "Learn", color: "--c-learn" },
  hand: { label: "Hand-code, AI off", color: "--c-hand" },
  build: { label: "Build", color: "--c-build" },
  verify: { label: "Done when", color: "--c-verify" },
  review: { label: "Review and ship", color: "--c-review" },
};
const ORDER: TaskType[] = ["learn", "hand", "build", "verify", "review"];

export function TaskCard({ n }: { n: number }) {
  const s = useAppState();
  const tasks = TASKS[n - 1];
  const p = dayProgress(s, n);
  const minimum = s.checks[`d${n}h`] && s.checks[`d${n}r2`];

  return (
    <section className="card" aria-label={`Tasks for day ${n}`}>
      <div className="row">
        <h2>Tasks</h2>
        <Badge kind="num">{p.done} / {p.total}</Badge>
        <div className="spacer" />
        <button className="btn sm" type="button" onClick={() => completeDay(n, !p.complete)}>
          {p.complete ? "Clear all" : "Complete day"}
        </button>
      </div>
      <div style={{ marginTop: 10 }}><Bar frac={p.frac} /></div>
      {ORDER.map((type) => {
        const items = tasks.filter((t) => t.type === type);
        if (!items.length) return null;
        return (
          <div key={type} className="group" style={{ ["--gc" as string]: `var(${TYPES[type].color})` }}>
            <h3>{TYPES[type].label}</h3>
            {items.map((t) => (
              <label key={t.id} className="task" htmlFor={`t-${t.id}`}>
                <input id={`t-${t.id}`} type="checkbox" checked={!!s.checks[t.id]} onChange={(e) => setTask(t.id, e.target.checked)} />
                <span className="t"><Rich text={t.text} /></span>
              </label>
            ))}
          </div>
        );
      })}
      <div className={`mvd${minimum ? " ok" : ""}`}>
        {minimum
          ? "Minimum viable day met: drill done and code pushed. Anything more is a bonus."
          : "Minimum viable day: finish the hand-code drill and push one commit. Do that on bad days."}
      </div>
    </section>
  );
}
