import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { seedItems, seedSources } from "../data/seedData";
import { schemaSql } from "./schema";

const dataDir = path.resolve(__dirname, "../../data");
const dbPath = path.join(dataDir, "curiocast.db");

let database: Database.Database | null = null;

function ensureDataDir() {
  fs.mkdirSync(dataDir, { recursive: true });
}

function seedPrefs(db: Database.Database) {
  const defaults: Record<string, string> = {
    randomnessPercent: "15",
    backgroundFriendly: "false",
    queueLength: "10",
    language: "en"
  };
  const insert = db.prepare("INSERT OR IGNORE INTO user_prefs (key, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(defaults)) {
    insert.run(key, value);
  }
}

function seedSourcesAndItems(db: Database.Database) {
  const sourceInsert = db.prepare(
    "INSERT OR IGNORE INTO sources (type, name, config_json) VALUES (?, ?, ?)"
  );
  for (const source of seedSources) {
    sourceInsert.run(source.type, source.name, JSON.stringify(source.config));
  }

  const sourceRows = db
    .prepare("SELECT id, name FROM sources")
    .all() as Array<{ id: number; name: string }>;
  const sourceMap = new Map(sourceRows.map((row) => [row.name, row.id]));

  const itemInsert = db.prepare(`
    INSERT OR IGNORE INTO items
      (source_id, provider, url, title, description, author, duration, tags, published_at, thumbnail_url, raw_json)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const item of seedItems) {
    itemInsert.run(
      sourceMap.get(item.sourceName) ?? null,
      item.provider,
      item.url,
      item.title,
      item.description,
      item.author,
      item.duration,
      JSON.stringify(item.tags),
      item.published_at,
      item.thumbnail_url ?? null,
      JSON.stringify(item.raw_json ?? {})
    );
  }
}

export function getDb() {
  if (database) {
    return database;
  }

  ensureDataDir();
  database = new Database(dbPath);
  database.pragma("journal_mode = WAL");
  database.exec(schemaSql);
  seedPrefs(database);
  seedSourcesAndItems(database);
  return database;
}
