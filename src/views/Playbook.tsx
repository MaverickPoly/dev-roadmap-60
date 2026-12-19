import { CheckItem } from "../components/CheckItem";
import { AGENT_SEC, PHASE2_NOTES, RULES, SCHEDULE } from "../data";

export function Playbook() {
  return (
    <div className="grid2">
      <div className="stack">
        <section className="card">
          <h2>The rule: AI writes, you own</h2>
          <p className="muted" style={{ marginTop: 6 }}>Let agents write most of the code, but never merge anything you cannot explain, run and debug yourself.</p>
          <ol style={{ paddingLeft: 20, margin: "10px 0 0" }}>
            {RULES.map(([title, body]) => <li key={title} style={{ marginBottom: 8 }}><b>{title} </b>{body}</li>)}
          </ol>
        </section>
        <section className="card">
          <h2>Agent security checklist</h2>
          <p className="muted small" style={{ marginTop: 6 }}>Use it every time you give an agent a tool.</p>
          <div style={{ marginTop: 6 }}>
            {AGENT_SEC.map((t, i) => <CheckItem key={i} map="setup" k={`as${i}`} text={t} />)}
          </div>
        </section>
      </div>
      <div className="stack">
        <section className="card">
          <h2>Daily schedule</h2>
          <div className="scroll-x" style={{ marginTop: 8 }}>
            <table className="tbl">
              <thead><tr>{["Block", "Full day (min)", "Light day (min)", "What happens"].map((x) => <th key={x}>{x}</th>)}</tr></thead>
              <tbody>{SCHEDULE.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>Full day is about 6.5 hours. Use the light day (about 3 hours) when school is running, and the full schedule on weekends.</p>
        </section>
        <section className="card">
          <h2>If you miss a day</h2>
          <p style={{ marginTop: 6 }}>Do the minimum viable day: one hand-code drill and one commit. Do not repay lost hours, never move a week's end date, and drop starred or stretch items before touching flagship work.</p>
        </section>
        <section className="card">
          <h2>Phase 2 principles (Days 31-60)</h2>
          <ul style={{ paddingLeft: 18, margin: "8px 0 0" }}>
            {PHASE2_NOTES.map(([title, body]) => <li key={title} style={{ marginBottom: 6 }}><b>{title} </b>{body}</li>)}
          </ul>
        </section>
        <section className="card">
          <h2>Shortcuts</h2>
          <p className="small" style={{ marginTop: 6 }}>
            <code>t</code> today · <code>← →</code> previous and next day · <code>/</code> search on Plan and Resources · <code>1-6</code> switch tabs
          </p>
        </section>
      </div>
    </div>
  );
}
