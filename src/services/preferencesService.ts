import { getDb } from "../db/database";
import { UserPrefs } from "../types";

const defaults: UserPrefs = {
  randomnessPercent: 15,
  backgroundFriendly: false,
  queueLength: 10,
  language: "en"
};

export function getUserPrefs(): UserPrefs {
  const rows = getDb()
    .prepare("SELECT key, value FROM user_prefs")
    .all() as Array<{ key: string; value: string }>;

  const prefs = { ...defaults };
  for (const row of rows) {
    if (row.key === "randomnessPercent") {
      prefs.randomnessPercent = Number(row.value) || defaults.randomnessPercent;
    } else if (row.key === "backgroundFriendly") {
      prefs.backgroundFriendly = row.value === "true";
    } else if (row.key === "queueLength") {
      prefs.queueLength = Number(row.value) || defaults.queueLength;
    } else if (row.key === "language") {
      prefs.language = row.value || defaults.language;
    }
  }
  return prefs;
}

export function updatePrefs(updates: Partial<UserPrefs>) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO user_prefs (key, value)
    VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);
  for (const [key, value] of Object.entries(updates)) {
    if (value === undefined) {
      continue;
    }
    stmt.run(key, String(value));
  }
}
