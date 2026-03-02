import { SourceType } from "../types";

export interface SeedSource {
  name: string;
  type: SourceType;
  config: Record<string, unknown>;
}

export interface SeedItem {
  sourceName: string;
  provider: string;
  url: string;
  title: string;
  description: string;
  author: string;
  duration: number | null;
  tags: string[];
  published_at: string;
  thumbnail_url?: string;
  raw_json?: Record<string, unknown>;
}

export const seedSources: SeedSource[] = [
  {
    name: "NPR Life Kit",
    type: "podcast_rss",
    config: {
      url: "https://feeds.npr.org/510338/podcast.xml",
      category: "podcast"
    }
  },
  {
    name: "99% Invisible",
    type: "podcast_rss",
    config: {
      url: "https://feeds.simplecast.com/BqbsxVfO",
      category: "design"
    }
  },
  {
    name: "Aeon Essays",
    type: "rss",
    config: {
      url: "https://aeon.co/feed.rss",
      category: "essays"
    }
  },
  {
    name: "Crash Course",
    type: "youtube_rss",
    config: {
      url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCX6b17PVsYBQ0ip5gyeme-Q",
      category: "education"
    }
  },
  {
    name: "Curiosity Pool",
    type: "curiosity_pool",
    config: {
      enabled: false,
      note: "Phase 2 stub for a shared curiosity pool."
    }
  },
  {
    name: "Watch Later",
    type: "watch_later",
    config: {
      urls: [
        "https://www.youtube.com/watch?v=5MgBikgcWnY"
      ]
    }
  }
];

export const seedItems: SeedItem[] = [
  {
    sourceName: "NPR Life Kit",
    provider: "podcast",
    url: "https://www.npr.org/2025/01/15/life-kit-focus-rituals",
    title: "Tiny rituals that make deep work less fragile",
    description: "A practical conversation about focus rituals, attention hygiene, and building calmer work blocks.",
    author: "NPR Life Kit",
    duration: 1380,
    tags: ["focus", "work", "habits", "productivity"],
    published_at: "2025-01-15T08:00:00.000Z"
  },
  {
    sourceName: "NPR Life Kit",
    provider: "podcast",
    url: "https://www.npr.org/2025/01/29/life-kit-rest-attention",
    title: "What healthy rest does to your attention span",
    description: "Why your brain treats quality rest as fuel for better attention and creative recall.",
    author: "NPR Life Kit",
    duration: 1620,
    tags: ["rest", "attention", "mental health"],
    published_at: "2025-01-29T08:00:00.000Z"
  },
  {
    sourceName: "99% Invisible",
    provider: "podcast",
    url: "https://99percentinvisible.org/episode/ambient-architecture/",
    title: "Ambient architecture and the sound of public space",
    description: "A longform design story about how sonic environments shape attention, memory, and comfort.",
    author: "99% Invisible",
    duration: 2480,
    tags: ["design", "architecture", "audio", "ambient"],
    published_at: "2025-02-11T08:00:00.000Z"
  },
  {
    sourceName: "Aeon Essays",
    provider: "rss",
    url: "https://aeon.co/essays/how-curiosity-keeps-expertise-from-going-stale",
    title: "How curiosity keeps expertise from going stale",
    description: "An essay about metabolizing adjacent ideas without losing the craft you already have.",
    author: "Aeon",
    duration: 900,
    tags: ["curiosity", "expertise", "learning"],
    published_at: "2025-02-02T08:00:00.000Z"
  },
  {
    sourceName: "Aeon Essays",
    provider: "rss",
    url: "https://aeon.co/essays/why-boring-background-input-can-be-good-for-thinking",
    title: "Why boring background input can be good for thinking",
    description: "A reflective piece on low-voltage media, monotony, and preserving cognitive bandwidth.",
    author: "Aeon",
    duration: 780,
    tags: ["background", "thinking", "attention"],
    published_at: "2025-01-20T08:00:00.000Z"
  },
  {
    sourceName: "Crash Course",
    provider: "youtube",
    url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    title: "The hidden math of recommendation systems",
    description: "A friendly explainer on ranking, feedback loops, and why entropy matters in healthy discovery systems.",
    author: "Crash Course",
    duration: 710,
    tags: ["math", "recommendation", "systems", "education"],
    published_at: "2025-02-18T08:00:00.000Z"
  },
  {
    sourceName: "Crash Course",
    provider: "youtube",
    url: "https://www.youtube.com/watch?v=9bZkp7q19f0",
    title: "Documentaries, lectures, and weird knowledge seeds",
    description: "A quick lecture on why one strange idea a day can unlock better analogies and better questions.",
    author: "Crash Course",
    duration: 1320,
    tags: ["lecture", "documentary", "learning", "serendipity"],
    published_at: "2025-02-25T08:00:00.000Z"
  },
  {
    sourceName: "Watch Later",
    provider: "web",
    url: "https://www.youtube.com/watch?v=5MgBikgcWnY",
    title: "Field recording mix for concentrated work",
    description: "Longform ambient background audio with field recordings and no spoken interruptions.",
    author: "User import",
    duration: 3600,
    tags: ["ambient", "focus", "background"],
    published_at: "2025-02-10T08:00:00.000Z"
  },
  {
    sourceName: "Curiosity Pool",
    provider: "curiosity_pool",
    url: "https://example.com/community/fermentation-design",
    title: "What fermentation teaches about patient systems design",
    description: "A deliberately orthogonal knowledge seed connecting food science, iteration, and product architecture.",
    author: "Curiosity Pool",
    duration: 1100,
    tags: ["food science", "systems", "design", "orthogonal"],
    published_at: "2025-01-05T08:00:00.000Z"
  }
];
