import { useState } from "react";
import { Link } from "react-router-dom";
import { DAYS, PHASES, WEEKS, type Day } from "../data";
import { Bar, Chip } from "../components/ui";
import { dayDate, fmtDate, pad } from "../lib/dates";
import { currentDay, dayProgress } from "../lib/progress";
import { useAppState } from "../lib/store";

const haystack = (d: Day) =>
  [d.title, d.focus, d.drill, ...d.learn, ...d.build, d.done].join(" ").toLowerCase();

export function Plan() {
  const s = useAppState();
  const cur = currentDay(s);
  const [q, setQ] = useState("");
  const [hide, setHide] = useState(false);
  const query = q.toLowerCase();

  const sections = WEEKS.map((w) => {
    const days = DAYS.filter(
      (d) => d.n >= w.days[0] && d.n <= w.days[1] && (!query || haystack(d).includes(query)) && !(hide && dayProgress(s, d.n).complete),
    );
    let done = 0, total = 0;
    for (let n = w.days[0]; n <= w.days[1]; n++) {
      const p = dayProgress(s, n);
      done += p.done;
      total += p.total;
    }
    return { w, days, done, total };
  }).filter((x) => x.days.length);

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <input id="plan-q" type="search" placeholder="Search days and tasks (press /)" aria-label="Search days and tasks" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Chip pressed={hide} onClick={() => setHide(!hide)}>Hide completed days</Chip>
      </div>
      {sections.map(({ w, days, done, total }) => (
        <div key={w.n}>
          {PHASES.filter((ph) => ph.days[0] === w.days[0]).map((ph) => (
            <div key={ph.n} style={{ margin: "8px 0 14px", paddingBottom: 8, borderBottom: "2px solid var(--ink)" }}>
              <div className="eyebrow">{ph.name}</div>
              <p className="muted" style={{ margin: "2px 0 0" }}>{ph.goal}</p>
            </div>
          ))}
          <section className="week">
            <div className="week-head">
              <h2>Week {w.n}: {w.title}</h2>
              <span className="small muted num">{fmtDate(dayDate(s.start, w.days[0]))} to {fmtDate(dayDate(s.start, w.days[1]))}</span>
              <Bar frac={done / total} />
              <span className="small muted num">{Math.round((done / total) * 100)}%</span>
            </div>
            <p className="muted">{w.goal}</p>
            {days.map((d) => {
              const p = dayProgress(s, d.n);
              const isToday = cur.state === "live" && cur.n === d.n;
              return (
                <Link key={d.n} className="dayrow" to={`/day/${d.n}`}>
                  <div className="dn">{pad(d.n)}</div>
                  <div className="dt">
                    <b>{d.title}</b>
                    <div className="small muted">{fmtDate(dayDate(s.start, d.n))} · {d.focus}</div>
                  </div>
                  <Bar frac={p.frac} />
                  <span className={`badge num${p.complete ? " good" : isToday ? " today" : ""}`}>
                    {p.complete ? "Done" : isToday ? "Today" : `${p.done}/${p.total}`}
                  </span>
                </Link>
              );
            })}
          </section>
        </div>
      ))}
      {!sections.length && <p className="empty">No days match.</p>}
    </div>
  );
}
