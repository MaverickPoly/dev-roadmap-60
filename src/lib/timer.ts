import { useSyncExternalStore } from "react";
import { pad } from "./dates";
import { addMinutes } from "./actions";
import { toast } from "./toast";

export const TIMER_LABELS = { learn: "Learn", hand: "Hand-code", build: "Build", review: "Review" } as const;
export type TimerType = keyof typeof TIMER_LABELS;

export interface TimerState {
  mins: number;
  type: TimerType;
  day: number;
  endAt: number | null;
  remaining: number;
  tick: number;
}

const KEY = "devroadmap.timer.v1";

function load(): TimerState {
  const base: TimerState = { mins: 50, type: "build", day: 1, endAt: null, remaining: 50 * 60000, tick: 0 };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...base, ...JSON.parse(raw), tick: 0 };
  } catch {
    /* ignore */
  }
  return base;
}

let T = load();
const listeners = new Set<() => void>();

function set(patch: Partial<TimerState>, save = true) {
  T = { ...T, ...patch };
  if (save) {
    try {
      const { tick: _tick, ...rest } = T;
      localStorage.setItem(KEY, JSON.stringify(rest));
    } catch {
      /* ignore */
    }
  }
  listeners.forEach((l) => l());
}

export const remainingMs = (t: TimerState = T) => (t.endAt ? Math.max(0, t.endAt - Date.now()) : t.remaining);

export function timerFace(t: TimerState = T) {
  const s = Math.ceil(remainingMs(t) / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

export const timerRunning = (t: TimerState = T) => t.endAt !== null;

export const resetTimer = () => set({ endAt: null, remaining: T.mins * 60000 });
export const setTimerType = (type: TimerType) => set({ type });
export const setTimerMins = (mins: number) => set({ mins, endAt: null, remaining: mins * 60000 });

export function startTimer(day: number) {
  if (!T.endAt) set({ day, endAt: Date.now() + T.remaining });
}

export function pauseTimer() {
  if (T.endAt) set({ remaining: remainingMs(), endAt: null });
}

/** Log the minutes elapsed so far and reset. */
export function logTimer() {
  pauseTimer();
  const elapsed = Math.floor((T.mins * 60000 - remainingMs()) / 60000);
  if (elapsed >= 1) {
    addMinutes(T.day, T.type, elapsed);
    toast(`Logged ${elapsed} min of ${TIMER_LABELS[T.type]} on Day ${T.day}`);
  }
  resetTimer();
}

function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = new Ctx(), o = c.createOscillator(), g = c.createGain();
    o.connect(g);
    g.connect(c.destination);
    g.gain.value = 0.08;
    o.frequency.value = 660;
    o.start();
    setTimeout(() => { o.stop(); void c.close(); }, 350);
  } catch {
    /* audio not available */
  }
}

/** Called twice a second by <TimerRunner/>. Finishes the block when time is up. */
export function tickTimer() {
  if (T.endAt && remainingMs() <= 0) {
    addMinutes(T.day, T.type, T.mins);
    toast(`Timer done: ${T.mins} min logged on Day ${T.day}`);
    beep();
    resetTimer();
    return;
  }
  set({ tick: T.tick + 1 }, false);
}

export const useTimer = () =>
  useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    () => T,
  );
