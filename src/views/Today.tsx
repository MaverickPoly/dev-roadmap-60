import { N } from "../data";
import { DayLayout } from "../components/DayLayout";
import { Hero } from "../components/Hero";
import { Strip } from "../components/Strip";
import { Tile } from "../components/ui";
import { allProgress, currentDay, hrs, streak, totalMinutes } from "../lib/progress";
import { useAppState } from "../lib/store";

export function Today() {
  const s = useAppState();
  const cur = currentDay(s);
  const ap = allProgress(s);
  return (
    <div>
      <Hero n={cur.n} />
      <div className="tiles">
        <Tile value={`${Math.round((ap.done / ap.total) * 100)}%`} label={`tasks done (${ap.done} of ${ap.total})`} />
        <Tile value={`${ap.days} / ${N}`} label="days complete" />
        <Tile value={String(streak(s))} label="day streak" />
        <Tile value={hrs(totalMinutes(s))} label="hours logged" />
      </div>
      <Strip selected={cur.n} />
      {cur.state === "after" && (
        <div className="card" style={{ marginBottom: 14 }}>
          All {N} days are over. Open Checkpoints to fill in the scorecard and write your six-month plan.
        </div>
      )}
      <DayLayout n={cur.n} />
    </div>
  );
}
