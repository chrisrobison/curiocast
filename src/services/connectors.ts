import Parser from "rss-parser";
import { upsertItem } from "../repositories/itemRepository";
import { listSources } from "../repositories/sourceRepository";
import { SourceRecord } from "../types";
import { tokenize, uniq } from "../lib/utils";

const parser = new Parser({
  customFields: {
    item: ["itunes:duration", "media:thumbnail"]
  }
});

function durationToSeconds(value: unknown): number | null {
  if (typeof value === "number") {
    return value;
  }
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }
  const text = value.trim();
  if (/^\d+$/.test(text)) {
    return Number(text);
  }
  const parts = text.split(":").map((part) => Number(part));
  if (parts.some(Number.isNaN)) {
    return null;
  }
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function inferProvider(source: SourceRecord) {
  if (source.type === "youtube_rss") {
    return "youtube";
  }
  if (source.type === "podcast_rss") {
    return "podcast";
  }
  if (source.type === "curiosity_pool") {
    return "curiosity_pool";
  }
  if (source.type === "watch_later") {
    return "web";
  }
  return "rss";
}

function makeTags(title: string, description: string, existing: string[] = []) {
  return uniq([...existing, ...tokenize(`${title} ${description}`)]).slice(0, 12);
}

async function ingestFeed(source: SourceRecord) {
  const config = JSON.parse(source.config_json) as { url?: string };
  if (!config.url) {
    return 0;
  }

  const feed = await parser.parseURL(config.url);
  let count = 0;
  for (const entry of feed.items.slice(0, 20)) {
    const url = entry.link || entry.guid;
    if (!url) {
      continue;
    }
    const title = entry.title?.trim() || "Untitled";
    const description = (entry.contentSnippet || entry.content || "").trim();
    const author =
      entry.creator || (entry as unknown as { author?: string }).author || feed.title || source.name;
    const tags = makeTags(
      title,
      description,
      (entry.categories || []).map((value) => value.toLowerCase())
    );
    const thumbnail =
      typeof entry.enclosure?.url === "string"
        ? entry.enclosure.url
        : typeof (entry as any)["media:thumbnail"] === "string"
          ? (entry as any)["media:thumbnail"]
          : null;

    upsertItem({
      sourceId: source.id,
      provider: inferProvider(source),
      url,
      title,
      description,
      author,
      duration: durationToSeconds((entry as any)["itunes:duration"]),
      tags,
      publishedAt: entry.isoDate || entry.pubDate || null,
      thumbnailUrl: thumbnail,
      rawJson: entry as unknown as Record<string, unknown>
    });
    count += 1;
  }
  return count;
}

function ingestWatchLater(source: SourceRecord) {
  const config = JSON.parse(source.config_json) as { urls?: string[] };
  const urls = Array.isArray(config.urls) ? config.urls : [];
  let count = 0;
  for (const url of urls) {
    upsertItem({
      sourceId: source.id,
      provider: "web",
      url,
      title: "Watch later link",
      description: "User-supplied link queued for later review.",
      author: source.name,
      duration: null,
      tags: ["watch-later"],
      publishedAt: new Date().toISOString(),
      thumbnailUrl: null,
      rawJson: { imported: true }
    });
    count += 1;
  }
  return count;
}

export async function refreshSources() {
  const sources = listSources();
  let ingested = 0;

  for (const source of sources) {
    try {
      if (source.type === "watch_later") {
        ingested += ingestWatchLater(source);
      } else if (source.type === "curiosity_pool") {
        continue;
      } else {
        ingested += await ingestFeed(source);
      }
    } catch (error) {
      console.warn(`Failed to refresh source ${source.name}:`, error);
    }
  }

  return { sourceCount: sources.length, ingested };
}
