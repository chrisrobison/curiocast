import { getDb } from "../db/database";
import { SourceRecord, SourceType } from "../types";

export interface CreateSourceInput {
  type: SourceType;
  name: string;
  config: Record<string, unknown>;
}

export function listSources(): SourceRecord[] {
  const rows = getDb()
    .prepare("SELECT id, type, name, config_json, created_at FROM sources ORDER BY id ASC")
    .all() as SourceRecord[];
  return rows;
}

export function createSource(input: CreateSourceInput): SourceRecord {
  const db = getDb();
  const stmt = db.prepare("INSERT INTO sources (type, name, config_json) VALUES (?, ?, ?)");
  const result = stmt.run(input.type, input.name, JSON.stringify(input.config));
  const source = db
    .prepare("SELECT id, type, name, config_json, created_at FROM sources WHERE id = ?")
    .get(result.lastInsertRowid) as SourceRecord;
  return source;
}

export function getSourceByName(name: string) {
  return getDb()
    .prepare("SELECT id, type, name, config_json, created_at FROM sources WHERE name = ?")
    .get(name) as SourceRecord | undefined;
}
