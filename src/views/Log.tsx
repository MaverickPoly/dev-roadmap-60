import { useEffect, useState } from "react";
import { DAYS, REVIEW_QS, WEEKS } from "../data";
import { Chip } from "../components/ui";
import { DataCard } from "../components/DataCard";
import { currentDay } from "../lib/progress";
import { dateKey } from "../lib/dates";
import { update, useAppState } from "../lib/store";
import { toast } from "../lib/toast";

const DRAFT_KEY = "devroadmap.draft";
interface Draft { day: string; shipped: string; broke: string; next: string }

function loadDraft(day: number): Draft {
  const base: Draft = { day: String(day), shipped: "", broke: "", next: "" };
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return base;
}

export function Log() {
  const s = useAppState();
  const [draft, setDraft] = useState<Draft>(() => loadDraft(currentDay(s).n));
  const [week, setWeek] = useState(1);

  // Keep the half-written entry if you switch tabs.
  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch { /* ignore */ }
  }, [draft]);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const save = () => {
    if (!draft.shipped && !draft.broke && !draft.next) return toast("Write something first");
    update((d) => {
      d.log.push({ ts: Date.now(), day: +draft.day, shipped: draft.shipped, broke: draft.broke, next: draft.next });
      d.active[dateKey(new Date())] = true;
    });
    setDraft((d) => ({ ...d, shipped: "", broke: "", next: "" }));
    toast("Entry saved");
  };

  return (
    <div className="grid2">
      <div className="stack">
        <section className="card">
          <h2>Dev-log entry</h2>
          <label className="f" htmlFor="lg-day">Day</label>
          <select id="lg-day" value={draft.day} onChange={(e) => patch({ day: e.target.value })}>
            {DAYS.map((d) => <option key={d.n} value={d.n}>Day {d.n}: {d.title}</option>)}
          </select>
          <label className="f" htmlFor="lg-ship">What shipped? Link it.</label>
          <textarea id="lg-ship" maxLength={1000} value={draft.shipped} onChange={(e) => patch({ shipped: e.target.value })} />
          <label className="f" htmlFor="lg-broke">What broke or surprised me, and what did it teach me?</label>
          <textarea id="lg-broke" maxLength={1000} value={draft.broke} onChange={(e) => patch({ broke: e.target.value })} />
          <label className="f" htmlFor="lg-next">What must not slip tomorrow?</label>
          <textarea id="lg-next" maxLength={600} value={draft.next} onChange={(e) => patch({ next: e.target.value })} />
          <div style={{ marginTop: 12 }}>
            <button className="btn primary" type="button" onClick={save}>Save entry</button>
          </div>
        </section>

        <section className="card">
          <h2>Entries</h2>
          <div style={{ marginTop: 6 }}>
            {!s.log.length && <p className="empty">No entries yet. Write one at the end of each day.</p>}
            {[...s.log].reverse().map((e) => (
              <div key={e.ts} className="logentry">
                <div className="row">
                  <b>Day {e.day}</b>
                  <span className="small muted">{new Date(e.ts).toLocaleString()}</span>
                  <div className="spacer" />
                  <button className="btn sm ghost" type="button" onClick={() => update((d) => { d.log = d.log.filter((x) => x.ts !== e.ts); })}>Delete</button>
                </div>
                <dl>
                  <dt>Shipped</dt><dd>{e.shipped || "-"}</dd>
                  <dt>Broke or learned</dt><dd>{e.broke || "-"}</dd>
                  <dt>Tomorrow</dt><dd>{e.next || "-"}</dd>
                </dl>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="stack">
        <section className="card">
          <h2>Weekly review (Sunday, 30 min)</h2>
          <div className="chips" style={{ margin: "10px 0 0" }} role="group" aria-label="Week">
            {WEEKS.map((w) => <Chip key={w.n} pressed={w.n === week} onClick={() => setWeek(w.n)}>Week {w.n}</Chip>)}
          </div>
          <div>
            {REVIEW_QS.map((q, i) => (
              <div key={`${week}-${i}`}>
                <label className="f" htmlFor={`rv-${week}-${i}`}>{i + 1}. {q}</label>
                <textarea
                  id={`rv-${week}-${i}`}
                  style={{ minHeight: 60 }}
                  maxLength={800}
                  value={s.reviews[week]?.[i] ?? ""}
                  onChange={(e) => update((d) => {
                    d.reviews[week] = d.reviews[week] ?? [];
                    d.reviews[week][i] = e.target.value;
                  })}
                />
              </div>
            ))}
          </div>
        </section>
        <DataCard />
      </div>
    </div>
  );
}
