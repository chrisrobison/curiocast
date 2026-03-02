export type SourceType =
  | "youtube_rss"
  | "podcast_rss"
  | "rss"
  | "watch_later"
  | "curiosity_pool";

export type InteractionEventType =
  | "launched"
  | "completed"
  | "skipped"
  | "liked"
  | "disliked"
  | "saved";

export type InjectionBucket = "core" | "adjacent" | "orthogonal" | "random";

export interface SourceRecord {
  id: number;
  type: SourceType;
  name: string;
  config_json: string;
  created_at: string;
}

export interface ItemRecord {
  id: number;
  source_id: number | null;
  source_type?: SourceType | null;
  source_config?: Record<string, unknown> | null;
  provider: string;
  url: string;
  title: string;
  description: string;
  author: string;
  duration: number | null;
  tags: string[];
  published_at: string | null;
  thumbnail_url: string | null;
  raw_json: string;
}

export interface InteractionRecord {
  id: number;
  item_id: number;
  event_type: InteractionEventType;
  timestamp: string;
  context_json: string;
}

export interface QueueEntry {
  itemId: number;
  title: string;
  provider: string;
  url: string;
  sourceName: string;
  author: string;
  duration: number | null;
  bucket: InjectionBucket;
  rationale: string;
  score: number;
}

export interface QueueRecord {
  id: number;
  date: string;
  items_json: string;
  rationale_json: string;
  created_at: string;
}

export interface UserPrefs {
  randomnessPercent: number;
  backgroundFriendly: boolean;
  queueLength: number;
  language: string;
}

export interface CandidateItem extends ItemRecord {
  sourceName: string;
  keywordSet: Set<string>;
  scores: {
    relevance: number;
    novelty: number;
    quality: number;
    total: number;
  };
  bucket: InjectionBucket;
  rationaleSeed: string[];
}

export interface QueueGenerationResult {
  date: string;
  briefing: string;
  items: QueueEntry[];
}

export interface StatsResponse {
  totalSources: number;
  totalItems: number;
  totalInteractions: number;
  byBucket: Record<InjectionBucket, number>;
  recentSignals: Array<{ label: string; value: string | number }>;
}
