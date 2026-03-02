import { getDb } from "../db/database";
import { ItemRecord } from "../types";

export interface UpsertItemInput {
  sourceId: number | null;
  provider: string;
  url: string;
  title: string;
  description: string;
  author: string;
  duration: number | null;
  tags: string[];
  publishedAt: string | null;
  thumbnailUrl: string | null;
  rawJson: Record<string, unknown>;
}

function mapItem(row: any): ItemRecord {
  return {
    id: row.id,
    source_id: row.source_id,
    source_type: row.source_type ?? null,
    source_config: row.source_config_json ? JSON.parse(row.source_config_json) : null,
    provider: row.provider,
    url: row.url,
    title: row.title,
    description: row.description,
    author: row.author,
    duration: row.duration,
    tags: JSON.parse(row.tags || "[]"),
    published_at: row.published_at,
    thumbnail_url: row.thumbnail_url,
    raw_json: row.raw_json
  };
}

export function upsertItem(input: UpsertItemInput) {
  const db = getDb();
  db.prepare(`
    INSERT INTO items
      (source_id, provider, url, title, description, author, duration, tags, published_at, thumbnail_url, raw_json)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(url) DO UPDATE SET
      source_id = excluded.source_id,
      provider = excluded.provider,
      title = excluded.title,
      description = excluded.description,
      author = excluded.author,
      duration = excluded.duration,
      tags = excluded.tags,
      published_at = excluded.published_at,
      thumbnail_url = excluded.thumbnail_url,
      raw_json = excluded.raw_json
  `).run(
    input.sourceId,
    input.provider,
    input.url,
    input.title,
    input.description,
    input.author,
    input.duration,
    JSON.stringify(input.tags),
    input.publishedAt,
    input.thumbnailUrl,
    JSON.stringify(input.rawJson)
  );
}

export function listItemsWithSources() {
  const rows = getDb()
    .prepare(`
      SELECT
        i.id,
        i.source_id,
        i.provider,
        i.url,
        i.title,
        i.description,
        i.author,
        i.duration,
        i.tags,
        i.published_at,
        i.thumbnail_url,
        i.raw_json,
        s.type AS source_type,
        s.config_json AS source_config_json,
        COALESCE(s.name, 'Unassigned') AS sourceName
      FROM items i
      LEFT JOIN sources s ON s.id = i.source_id
      ORDER BY datetime(COALESCE(i.published_at, i.created_at)) DESC, i.id DESC
    `)
    .all() as any[];

  return rows.map((row) => ({
    ...mapItem(row),
    sourceName: row.sourceName as string
  }));
}

export function getItemById(itemId: number) {
  const row = getDb()
    .prepare(`
      SELECT
        i.id,
        i.source_id,
        i.provider,
        i.url,
        i.title,
        i.description,
        i.author,
        i.duration,
        i.tags,
        i.published_at,
        i.thumbnail_url,
        i.raw_json,
        s.type AS source_type,
        s.config_json AS source_config_json
      FROM items i
      LEFT JOIN sources s ON s.id = i.source_id
      WHERE i.id = ?
    `)
    .get(itemId) as any;

  return row ? mapItem(row) : undefined;
}
