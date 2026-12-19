import { DAYS } from "../data";
import { ResItem } from "./ResItem";

export function ResCard({ n }: { n: number }) {
  return (
    <section className="card">
      <h2>Resources for today</h2>
      <ul className="reslist" style={{ marginTop: 8 }}>
        {DAYS[n - 1].res.map((id) => <ResItem key={id} id={id} showDays={false} />)}
      </ul>
      <p className="small muted" style={{ marginTop: 8 }}>One primary source per day. More is not better; building is.</p>
    </section>
  );
}
