import { Link } from "react-router-dom";
import { DAYS, N, WEEKS } from "../data";
import { currentDay, dayProgress } from "../lib/progress";
import { useAppState } from "../lib/store";

export function Strip({ selected }: { selected?: number }) {
  const s = useAppState();
  const cur = currentDay(s);
  // Week starts get a gap, except the first day of each phase.
  const weekStarts = new Set(WEEKS.map((w) => w.days[0]).filter((d) => d !== 1 && d !== 31));
  return (
    <div className="strip-wrap">
      <div className="strip" role="list" aria-label={`${N} days`}>
        {DAYS.map((d) => {
          const p = dayProgress(s, d.n);
          const cls = ["cell", p.complete && "done", cur.state === "live" && cur.n === d.n && "today", selected === d.n && "sel", weekStarts.has(d.n) && "wk"]
            .filter(Boolean)
            .join(" ");
          return (
            <Link
              key={d.n}
              to={`/day/${d.n}`}
              className={cls}
              role="listitem"
              title={`Day ${d.n}: ${d.title} (${p.done}/${p.total})`}
              aria-label={`Day ${d.n}, ${Math.round(p.frac * 100)} percent done`}
            >
              <div className="fill" style={{ height: `${Math.round(p.frac * 100)}%` }} />
              <span className="num">{d.n}</span>
            </Link>
          );
        })}
      </div>
      <div className="legend">
        <span><i style={{ background: "var(--accent)" }} />Day complete</span>
        <span><i style={{ background: "var(--accent-soft)" }} />Partly done</span>
        <span><i style={{ outline: "2px solid var(--today)", borderColor: "transparent" }} />Today</span>
      </div>
    </div>
  );
}
