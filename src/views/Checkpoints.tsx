import { CheckItem } from "../components/CheckItem";
import { Field } from "../components/Field";
import { Badge } from "../components/ui";
import { FLAGSHIP, FLAGSHIP_OPTIONS, GATES, PRODUCT2, SCORE, SETUP, SETUP2 } from "../data";
import { update, useAppState, type AppState } from "../lib/store";

const fieldGrid = { gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", marginTop: 6 } as const;

export function Checkpoints() {
  const s = useAppState();
  const info = (k: string, label: string, placeholder?: string) => (
    <Field label={label} value={s.flagInfo[k] ?? ""} placeholder={placeholder} onChange={(v) => update((d) => { d.flagInfo[k] = v; })} />
  );
  const setScore = (key: string) => (v: string) => update((d: AppState) => { d.score[key] = v; });

  return (
    <div className="stack">
      <section className="card">
        <h2>Before Day 1 (about 2 hours)</h2>
        <div style={{ marginTop: 8 }}>
          {SETUP.map((t, i) => <CheckItem key={i} map="setup" k={`s${i}`} text={t} />)}
        </div>
        <Field
          label="Baseline: minutes from empty folder to CRUD API with auth, no agent"
          value={s.baseline}
          placeholder="e.g. 240 min, stuck on auth"
          onChange={(v) => update((d) => { d.baseline = v; })}
        />
      </section>

      <section className="card">
        <h2>Before Day 31 (about 1 hour)</h2>
        <div style={{ marginTop: 8 }}>
          {SETUP2.map((t, i) => <CheckItem key={i} map="setup" k={`p2s${i}`} text={t} />)}
        </div>
      </section>

      <div>
        <h2 style={{ marginBottom: 10 }}>Weekly gates</h2>
        <div className="grid2" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
          {GATES.map((g) => {
            const done = g.items.filter((_, i) => s.gates[`g${g.n}-${i}`]).length;
            return (
              <section key={g.n} className="card" style={{ margin: 0 }}>
                <div className="row">
                  <h3>Week {g.n} gate</h3>
                  <Badge>by {g.when}</Badge>
                  <Badge kind={`num ${done === g.items.length ? "good" : ""}`}>{done}/{g.items.length}</Badge>
                </div>
                <div style={{ marginTop: 6 }}>
                  {g.items.map((t, i) => <CheckItem key={i} map="gates" k={`g${g.n}-${i}`} text={t} />)}
                </div>
              </section>
            );
          })}
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>Miss a gate? Close it before new material and cut stretch items, not flagship work.</p>
      </div>

      <section className="card">
        <h2>Flagship project</h2>
        <div className="grid2" style={fieldGrid}>
          {info("name", "Name", "Decide by Day 3")}
          {info("pitch", "One-line pitch")}
          {info("repo", "Repo URL", "https://github.com/…")}
          {info("live", "Live URL", "https://…")}
        </div>
        <h3 style={{ marginTop: 16 }}>Must contain on Day 30</h3>
        <div style={{ marginTop: 6 }}>{FLAGSHIP.map((t, i) => <CheckItem key={i} map="flag" k={`f${i}`} text={t} />)}</div>
        <h3 style={{ marginTop: 16 }}>Options to choose from</h3>
        <ul className="small" style={{ paddingLeft: 18 }}>
          {FLAGSHIP_OPTIONS.map(([name, desc]) => <li key={name}><b>{name}. </b>{desc}</li>)}
        </ul>
      </section>

      <section className="card">
        <h2>Product 2 (Days 52-60)</h2>
        <div className="grid2" style={fieldGrid}>
          {info("p2name", "Name")}
          {info("p2who", "Who it is for and the problem")}
          {info("p2live", "Live URL", "https://…")}
          {info("p2users", "Pilot users so far", "0")}
        </div>
        <h3 style={{ marginTop: 16 }}>Must be true on Day 60</h3>
        <div style={{ marginTop: 6 }}>{PRODUCT2.map((t, i) => <CheckItem key={i} map="flag" k={`pr${i}`} text={t} />)}</div>
      </section>

      <section className="card">
        <h2>Scorecard: Day 0, 30 and 60</h2>
        <p className="muted small">Fill Day 0 during setup, Day 30 on 19 Jan and Day 60 on 18 Feb. Honest numbers matter more than good ones.</p>
        <div className="scroll-x">
          <table className="tbl">
            <thead>
              <tr>{["Skill", "How to measure", "Day 0", "Day 30", "Day 60", "Day 30 target", "Day 60 target"].map((x) => <th key={x}>{x}</th>)}</tr>
            </thead>
            <tbody>
              {SCORE.map((r) => (
                <tr key={r.k}>
                  <td><b>{r.skill}</b></td>
                  <td>{r.how}</td>
                  {(["0", "30", "60"] as const).map((day) => (
                    <td key={day} style={{ minWidth: 90 }}>
                      <input type="text" aria-label={`${r.skill} on day ${day}`} maxLength={60} value={s.score[r.k + day] ?? ""} onChange={(e) => setScore(r.k + day)(e.target.value)} />
                    </td>
                  ))}
                  <td>{r.target}</td>
                  <td>{r.t60 ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
