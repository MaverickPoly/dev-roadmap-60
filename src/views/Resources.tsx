import { useState } from "react";
import { AREAS, RES } from "../data";
import { ResItem } from "../components/ResItem";
import { Chip } from "../components/ui";
import { useAppState } from "../lib/store";

export function Resources() {
  const s = useAppState();
  const [q, setQ] = useState("");
  const [area, setArea] = useState("All");
  const [unused, setUnused] = useState(false);
  const query = q.toLowerCase();

  const groups = AREAS.filter((a) => area === "All" || a === area)
    .map((a) => ({
      a,
      ids: Object.keys(RES).filter((id) => {
        const r = RES[id];
        if (r.a !== a) return false;
        if (unused && s.used[id]) return false;
        return !query || `${r.t} ${r.n} ${r.k}`.toLowerCase().includes(query);
      }),
    }))
    .filter((g) => g.ids.length);

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <input id="res-q" type="search" placeholder="Search resources (press /)" aria-label="Search resources" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="chips" role="group" aria-label="Filter by area">
          {["All", ...AREAS].map((a) => <Chip key={a} pressed={a === area} onClick={() => setArea(a)}>{a}</Chip>)}
        </div>
        <Chip pressed={unused} onClick={() => setUnused(!unused)}>Not used yet</Chip>
      </div>
      {groups.map((g) => (
        <section key={g.a} className="card">
          <h3>{g.a}</h3>
          <div style={{ marginTop: 6 }}>
            <ul className="reslist">{g.ids.map((id) => <ResItem key={id} id={id} showDays />)}</ul>
          </div>
        </section>
      ))}
      {!groups.length && <p className="empty">No resources match.</p>}
      <p className="small muted">Links open the original sites and may move over time. Tick a resource when you have actually used it.</p>
    </div>
  );
}
