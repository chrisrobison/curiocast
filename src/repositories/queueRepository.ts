import { getDb } from "../db/database";
import { QueueGenerationResult, QueueRecord } from "../types";

export function saveQueue(date: string, result: QueueGenerationResult) {
  const db = getDb();
  db.prepare(`
    INSERT INTO queue (date, items_json, rationale_json)
    VALUES (?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      items_json = excluded.items_json,
      rationale_json = excluded.rationale_json,
      created_at = CURRENT_TIMESTAMP
  `).run(date, JSON.stringify(result.items), JSON.stringify({ briefing: result.briefing }));
}

export function getQueueByDate(date: string): QueueGenerationResult | null {
  const row = getDb()
    .prepare("SELECT id, date, items_json, rationale_json, created_at FROM queue WHERE date = ?")
    .get(date) as QueueRecord | undefined;
  if (!row) {
    return null;
  }
  const rationale = JSON.parse(row.rationale_json) as { briefing?: string };
  return {
    date: row.date,
    briefing: rationale.briefing ?? "",
    items: JSON.parse(row.items_json)
  };
}
