// Tiny localStorage store for game scores (client only).
export type Activity = "listen" | "complete" | "match" | "scramble" | "conversation";
export type ScoreEntry = { activity: Activity; correct: number; total: number; at: number };

const KEY = "kushalata_scores";

export function getScores(): ScoreEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addScore(entry: ScoreEntry) {
  if (typeof window === "undefined") return;
  const all = getScores();
  all.push(entry);
  try {
    localStorage.setItem(KEY, JSON.stringify(all.slice(-50)));
  } catch {
    // storage full or blocked — ignore
  }
}
