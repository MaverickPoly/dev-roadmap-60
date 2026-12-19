import { DAYS, N, WEEKS } from "../data";
import { dayDate, fmtDate, pad } from "../lib/dates";
import { currentDay, dayProgress } from "../lib/progress";
import { useAppState } from "../lib/store";
import { Badge } from "./ui";

export function Hero({ n }: { n: number }) {
  const s = useAppState();
  const d = DAYS[n - 1];
  const cur = currentDay(s);
  const p = dayProgress(s, n);
  const week = WEEKS.find((w) => n >= w.days[0] && n <= w.days[1])!;

  let badge: React.ReactNode = null;
  if (cur.state === "live" && n === cur.n) badge = <Badge kind="today">Today</Badge>;
  else if (cur.state === "before" && n === 1) {
    const left = 1 - cur.raw;
    badge = <Badge kind="accent">Starts in {left} day{left === 1 ? "" : "s"}</Badge>;
  } else if (!p.complete && n < cur.raw) badge = <Badge>Behind</Badge>;
  else if (p.complete) badge = <Badge kind="good">Complete</Badge>;

  return (
    <div className="hero">
      <div className="bignum num">{pad(n)}<small>/ {N}</small></div>
      <div>
        <div className="row">
          <span className="eyebrow">{fmtDate(dayDate(s.start, n))} · Week {week.n}: {week.title}</span>
          {badge}
        </div>
        <h1>{d.title}</h1>
        <p>{d.focus}</p>
      </div>
    </div>
  );
}
