import { getDb } from "../db/database";
import { InteractionEventType, InteractionRecord } from "../types";

export interface CreateInteractionInput {
  itemId: number;
  eventType: InteractionEventType;
  timestamp?: string;
  context?: Record<string, unknown>;
}

export function createInteraction(input: CreateInteractionInput): InteractionRecord {
  const db = getDb();
  const timestamp = input.timestamp ?? new Date().toISOString();
  const result = db
    .prepare(
      "INSERT INTO interactions (item_id, event_type, timestamp, context_json) VALUES (?, ?, ?, ?)"
    )
    .run(input.itemId, input.eventType, timestamp, JSON.stringify(input.context ?? {}));

  return db
    .prepare("SELECT id, item_id, event_type, timestamp, context_json FROM interactions WHERE id = ?")
    .get(result.lastInsertRowid) as InteractionRecord;
}

export function listInteractions() {
  return getDb()
    .prepare("SELECT id, item_id, event_type, timestamp, context_json FROM interactions ORDER BY timestamp DESC")
    .all() as InteractionRecord[];
}
