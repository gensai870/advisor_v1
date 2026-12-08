export type Announcement = {
  id: string;
  title: string;
  body: string;
  published_at: string; // YYYY-MM-DD
  published: boolean;
};

export const ANNOUNCEMENT_LIMITS = { title: 100, body: 2000 };

/** 2026-12-09 → 2026.12.09 */
export function fmtDate(d: string): string {
  return d.slice(0, 10).replace(/-/g, ".");
}

export function isDateString(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
}
