import { useSyncExternalStore } from "react";
import { START_DEFAULT } from "../data";

export interface LogEntry {
  ts: number;
  day: number;
  shipped: string;
  broke: string;
  next: string;
}

export interface AppState {
  v: 1;
  updated: number;
  start: string;
  checks: Record<string, string>;
  active: Record<string, boolean>;
  notes: Record<number, string>;
  time: Record<number, Record<string, number>>;
  log: LogEntry[];
  reviews: Record<number, string[]>;
  score: Record<string, string>;
  gates: Record<string, string>;
  flag: Record<string, string>;
  flagInfo: Record<string, string>;
  setup: Record<string, string>;
  used: Record<string, number>;
  baseline: string;
}

/** Same key the earlier single-file version used, so existing progress carries over. */
export const STORAGE_KEY = "devroadmap.v1";

export const blank = (): AppState => ({
  v: 1,
  updated: 0,
  start: START_DEFAULT,
  checks: {},
  active: {},
  notes: {},
  time: {},
  log: [],
  reviews: {},
  score: {},
  gates: {},
  flag: {},
  flagInfo: {},
  setup: {},
  used: {},
  baseline: "",
});

/** Merge unknown saved data over a blank state, so missing keys never crash. */
export const thaw = (o: unknown): AppState => ({ ...blank(), ...(JSON.parse(JSON.stringify(o ?? {})) as Partial<AppState>) });

export function isBackup(o: unknown): o is AppState {
  return !!o && typeof o === "object" && (o as AppState).v === 1 && typeof (o as AppState).checks === "object";
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return thaw(JSON.parse(raw));
  } catch {
    /* corrupt or unavailable storage: start fresh */
  }
  return blank();
}

let state: AppState = load();
const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked */
  }
}

export const getState = () => state;

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Apply a mutation to a copy of the state, save it and notify React. */
export function update(mutate: (draft: AppState) => void) {
  const next = structuredClone(state);
  mutate(next);
  next.updated = Date.now();
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function replaceState(next: AppState) {
  state = thaw(next);
  state.updated = Date.now();
  persist();
  listeners.forEach((l) => l());
}

/** Test helper. */
export function resetState() {
  state = blank();
  listeners.forEach((l) => l());
}

export const useAppState = () => useSyncExternalStore(subscribe, getState);
