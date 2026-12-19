const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const pad = (n: number) => (n < 10 ? "0" + n : String(n));

/** Local date as YYYY-MM-DD. */
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Date of day `n` (1-based) given the Day 1 date. */
export function dayDate(start: string, n: number): Date {
  const d = parseDate(start);
  d.setDate(d.getDate() + n - 1);
  return d;
}

export const fmtDate = (d: Date) => `${WD[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;

/** Which roadmap day a calendar date falls on (can be < 1 or > N). */
export function dayIndexOf(start: string, date: Date): number {
  const a = parseDate(dateKey(date)).getTime();
  const b = parseDate(start).getTime();
  return Math.round((a - b) / 864e5) + 1;
}
