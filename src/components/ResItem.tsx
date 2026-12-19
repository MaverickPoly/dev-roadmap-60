import { Link } from "react-router-dom";
import { DAYS, RES } from "../data";
import { setUsed } from "../lib/actions";
import { useAppState } from "../lib/store";

export function ResItem({ id, showDays }: { id: string; showDays: boolean }) {
  const s = useAppState();
  const r = RES[id];
  const days = showDays ? DAYS.filter((d) => d.res.includes(id)) : [];
  return (
    <li>
      <input
        type="checkbox"
        aria-label={`Mark ${r.t} as used`}
        checked={!!s.used[id]}
        onChange={(e) => setUsed(id, e.target.checked)}
      />
      <div className="rt">
        <a href={r.u} target="_blank" rel="noopener noreferrer">{r.t}</a>
        <div className="small muted"><span className="kind">{r.k}</span> · {r.n}</div>
        {days.length > 0 && (
          <div className="chips" style={{ marginTop: 4 }}>
            {days.map((d) => <Link key={d.n} className="badge" to={`/day/${d.n}`}>Day {d.n}</Link>)}
          </div>
        )}
      </div>
    </li>
  );
}
