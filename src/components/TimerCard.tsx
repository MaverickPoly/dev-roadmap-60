import { addMinutes } from "../lib/actions";
import { hrs, minutesOf } from "../lib/progress";
import { useAppState } from "../lib/store";
import { Chip } from "./ui";
import {
  TIMER_LABELS, type TimerType, logTimer, pauseTimer, resetTimer, setTimerMins, setTimerType, startTimer, timerFace, timerRunning, useTimer,
} from "../lib/timer";

export function TimerCard({ n }: { n: number }) {
  const s = useAppState();
  const t = useTimer();
  const running = timerRunning(t);
  const logged = s.time[n] ?? {};
  const types = Object.keys(TIMER_LABELS) as TimerType[];

  return (
    <section className="card" aria-label="Focus timer">
      <h2>Focus timer</h2>
      <div className="chips" style={{ marginTop: 10 }} role="group" aria-label="Block type">
        {types.map((k) => (
          <Chip key={k} pressed={t.type === k} onClick={() => setTimerType(k)}>{TIMER_LABELS[k]}</Chip>
        ))}
      </div>
      <div className="timer-face" aria-live="off">{timerFace(t)}</div>
      <div className="chips" role="group" aria-label="Length">
        {[25, 50, 60, 90].map((m) => (
          <Chip key={m} pressed={t.mins === m} disabled={running} onClick={() => setTimerMins(m)}>{m} min</Chip>
        ))}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn primary" type="button" onClick={() => (running ? pauseTimer() : startTimer(n))}>
          {running ? "Pause" : "Start"}
        </button>
        <button className="btn" type="button" onClick={logTimer}>Log and reset</button>
        <button className="btn ghost" type="button" onClick={resetTimer}>Discard</button>
      </div>
      <p className="small muted" style={{ marginTop: 12 }}>
        Day {n} logged: {hrs(minutesOf(s, n))} h. {types.map((k) => `${TIMER_LABELS[k]} ${logged[k] || 0}m`).join(", ")}
      </p>
      <div className="row small">
        <span className="muted">Add manually:</span>
        <button className="btn sm" type="button" onClick={() => addMinutes(n, t.type, 15)}>+15 min {TIMER_LABELS[t.type]}</button>
        <button className="btn sm ghost" type="button" onClick={() => addMinutes(n, t.type, -15)}>-15</button>
      </div>
    </section>
  );
}
