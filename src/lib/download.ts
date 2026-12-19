import { DAYS, N } from "../data";
import { dayDate, fmtDate } from "./dates";
import { allProgress, dayProgress, hrs, streak, totalMinutes } from "./progress";
import type { AppState } from "./store";

export function downloadText(filename: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function summaryMarkdown(s: AppState): string {
  const ap = allProgress(s);
  const lines = [
    "# Roadmap progress",
    "",
    `Exported ${new Date().toLocaleString()}`,
    "",
    `- Tasks: ${ap.done} / ${ap.total}`,
    `- Days complete: ${ap.days} / ${N}`,
    `- Streak: ${streak(s)} days`,
    `- Hours logged: ${hrs(totalMinutes(s))}`,
    "",
  ];
  for (const d of DAYS) {
    const p = dayProgress(s, d.n);
    const note = s.notes[d.n] ? " | " + s.notes[d.n].replace(/\s+/g, " ").slice(0, 160) : "";
    lines.push(`- Day ${d.n} (${fmtDate(dayDate(s.start, d.n))}) ${d.title}: ${p.done}/${p.total}${note}`);
  }
  return lines.join("\n");
}
