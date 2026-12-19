import { useEffect } from "react";
import { tickTimer, timerFace, timerRunning, useTimer } from "../lib/timer";

const BASE_TITLE = "60-day dev roadmap tracker";

/** Mounted once. Drives the timer and mirrors it in the tab title. */
export function TimerRunner() {
  const t = useTimer();
  useEffect(() => {
    const id = setInterval(tickTimer, 500);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    document.title = timerRunning(t) ? `${timerFace(t)} · ${BASE_TITLE}` : BASE_TITLE;
  }, [t]);
  return null;
}
