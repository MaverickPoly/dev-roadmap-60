import { Link, Navigate, useParams } from "react-router-dom";
import { N } from "../data";
import { DayLayout } from "../components/DayLayout";
import { Hero } from "../components/Hero";
import { Strip } from "../components/Strip";

export function Day() {
  const { n: param } = useParams();
  const n = Number(param);
  if (!Number.isInteger(n) || n < 1 || n > N) return <Navigate to="/" replace />;
  return (
    <div>
      <div className="daynav">
        <Link className="btn sm" to={n > 1 ? `/day/${n - 1}` : "/plan"} aria-label="Previous day">← {n > 1 ? `Day ${n - 1}` : "Plan"}</Link>
        <Link className="btn sm" to={n < N ? `/day/${n + 1}` : "/checkpoints"} aria-label="Next day">{n < N ? `Day ${n + 1}` : "Checkpoints"} →</Link>
        <div className="spacer" />
        <Link className="btn sm ghost" to="/">Back to today</Link>
      </div>
      <Hero n={n} />
      <Strip selected={n} />
      <DayLayout n={n} />
    </div>
  );
}
