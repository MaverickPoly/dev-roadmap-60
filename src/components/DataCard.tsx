import { useState } from "react";
import { downloadText, summaryMarkdown } from "../lib/download";
import { isBackup, replaceState, update, useAppState } from "../lib/store";
import { toast } from "../lib/toast";

export function DataCard() {
  const s = useAppState();
  const [box, setBox] = useState<string | null>(null);

  const restore = () => {
    try {
      const o = JSON.parse(box ?? "");
      if (!isBackup(o)) throw new Error("bad backup");
      replaceState(o);
      setBox(null);
      toast("Backup restored");
    } catch {
      toast("That is not a valid backup");
    }
  };

  return (
    <section className="card">
      <h2>Data and settings</h2>
      <label className="f" htmlFor="start-date">Day 1 date (change it if you start late; ticks stay)</label>
      <input
        id="start-date"
        type="date"
        aria-label="Start date"
        value={s.start}
        onChange={(e) => {
          if (!e.target.value) return;
          update((d) => { d.start = e.target.value; });
          toast("Start date updated");
        }}
      />
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn" type="button" onClick={() => downloadText("roadmap-progress.md", summaryMarkdown(s), "text/markdown")}>Export summary</button>
        <button className="btn" type="button" onClick={() => downloadText("roadmap-backup.json", JSON.stringify(s, null, 2), "application/json")}>Backup JSON</button>
        <button className="btn" type="button" onClick={() => setBox("")}>Paste to restore</button>
        <button className="btn ghost" type="button" onClick={restore} disabled={box === null}>Restore</button>
      </div>
      {box !== null && (
        <textarea
          aria-label="Paste a backup JSON here"
          placeholder="Paste a backup JSON here, then press Restore"
          style={{ marginTop: 10, fontFamily: "var(--font-mono)", fontSize: 12 }}
          autoFocus
          value={box}
          onChange={(e) => setBox(e.target.value)}
        />
      )}
      <p className="small muted" style={{ marginTop: 10 }}>
        Progress is saved in this browser only. Use Backup JSON now and then, and to move to another device.
      </p>
    </section>
  );
}
