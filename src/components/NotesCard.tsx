import { update, useAppState } from "../lib/store";

export function NotesCard({ n }: { n: number }) {
  const s = useAppState();
  return (
    <section className="card">
      <h2>Day {n} notes</h2>
      <div style={{ marginTop: 10 }}>
        <textarea
          aria-label={`Notes for day ${n}`}
          placeholder="What clicked, what broke, links, questions for later…"
          maxLength={4000}
          value={s.notes[n] ?? ""}
          onChange={(e) => update((d) => { d.notes[n] = e.target.value; })}
        />
      </div>
    </section>
  );
}
