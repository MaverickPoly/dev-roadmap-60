export type TaskType = "learn" | "hand" | "build" | "verify" | "review";

export interface Resource {
  t: string; // title
  a: string; // area
  k: string; // kind: doc, book, lab, ...
  u: string; // url
  n: string; // note
}

export interface Day {
  n: number;
  title: string;
  focus: string;
  learn: string[];
  drill: string;
  build: string[];
  done: string;
  res: string[];
}

export interface Week {
  n: number;
  days: [number, number];
  title: string;
  goal: string;
}

export interface Phase {
  n: number;
  name: string;
  days: [number, number];
  goal: string;
}

export interface Gate {
  n: number;
  when: string;
  items: string[];
}

export interface ScoreRow {
  k: string;
  skill: string;
  how: string;
  target: string;
  t60?: string;
}

export interface Task {
  id: string;
  type: TaskType;
  text: string;
}
