import { listItemsWithSources } from "../repositories/itemRepository";
import { listInteractions } from "../repositories/interactionRepository";
import { average, tokenize } from "../lib/utils";

export interface TasteProfile {
  keywordWeights: Map<string, number>;
  channelWeights: Map<string, number>;
  preferredDuration: number;
  fatigueByItemId: Map<number, number>;
  serendipityWeights: Map<string, number>;
  interactionCount: number;
}

const SIGNAL_WEIGHTS: Record<string, number> = {
  launched: 1,
  completed: 3,
  liked: 4,
  saved: 2,
  skipped: -2,
  disliked: -4
};

export function buildTasteProfile(): TasteProfile {
  const items = listItemsWithSources();
  const itemMap = new Map(items.map((item) => [item.id, item]));
  const interactions = listInteractions();

  const keywordWeights = new Map<string, number>();
  const channelWeights = new Map<string, number>();
  const fatigueByItemId = new Map<number, number>();
  const serendipityWeights = new Map<string, number>();
  const positiveDurations: number[] = [];

  for (const interaction of interactions) {
    const item = itemMap.get(interaction.item_id);
    if (!item) {
      continue;
    }
    const weight = SIGNAL_WEIGHTS[interaction.event_type] ?? 0;
    channelWeights.set(item.author, (channelWeights.get(item.author) ?? 0) + weight);
    fatigueByItemId.set(item.id, (fatigueByItemId.get(item.id) ?? 0) + 1);

    const keywords = new Set([...item.tags, ...tokenize(`${item.title} ${item.description}`)]);
    for (const keyword of keywords) {
      keywordWeights.set(keyword, (keywordWeights.get(keyword) ?? 0) + weight);
    }

    if (weight > 0 && item.duration) {
      positiveDurations.push(item.duration);
    }

    const context = JSON.parse(interaction.context_json || "{}") as { bucket?: string };
    if (interaction.event_type === "completed" && context.bucket && context.bucket !== "core") {
      serendipityWeights.set(
        context.bucket,
        (serendipityWeights.get(context.bucket) ?? 0) + 1
      );
    }
  }

  return {
    keywordWeights,
    channelWeights,
    preferredDuration: average(positiveDurations) || 1800,
    fatigueByItemId,
    serendipityWeights,
    interactionCount: interactions.length
  };
}
