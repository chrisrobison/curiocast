import { getDb } from "../db/database";
import { getQueueByDate } from "../repositories/queueRepository";
import { buildTasteProfile } from "./profileService";
import { isoDateDay } from "../lib/utils";
import { StatsResponse } from "../types";

export function getStats(): StatsResponse {
  const db = getDb();
  const sourceCount = (db.prepare("SELECT COUNT(*) as count FROM sources").get() as { count: number }).count;
  const itemCount = (db.prepare("SELECT COUNT(*) as count FROM items").get() as { count: number }).count;
  const interactionCount = (db
    .prepare("SELECT COUNT(*) as count FROM interactions")
    .get() as { count: number }).count;
  const todayQueue = getQueueByDate(isoDateDay());
  const profile = buildTasteProfile();

  const byBucket = { core: 0, adjacent: 0, orthogonal: 0, random: 0 };
  for (const item of todayQueue?.items ?? []) {
    byBucket[item.bucket] += 1;
  }

  const topKeywords = [...profile.keywordWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([keyword]) => keyword)
    .join(", ");

  return {
    totalSources: sourceCount,
    totalItems: itemCount,
    totalInteractions: interactionCount,
    byBucket,
    recentSignals: [
      {
        label: "Preferred session length",
        value: `${Math.round(profile.preferredDuration / 60)} min`
      },
      {
        label: "Top learned topics",
        value: topKeywords || "No interaction history yet"
      },
      {
        label: "Serendipity acceptance",
        value:
          (profile.serendipityWeights.get("adjacent") ?? 0) +
          (profile.serendipityWeights.get("orthogonal") ?? 0)
      }
    ]
  };
}
