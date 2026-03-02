import { createAiAdapter } from "./ai";
import { getUserPrefs } from "./preferencesService";
import { listItemsWithSources } from "../repositories/itemRepository";
import { buildTasteProfile } from "./profileService";
import { saveQueue } from "../repositories/queueRepository";
import { CandidateItem, InjectionBucket, QueueEntry, QueueGenerationResult } from "../types";
import { clamp, formatDuration, isoDateDay, tokenize } from "../lib/utils";

const ai = createAiAdapter();
const COLD_START_CORE_HINTS = new Set([
  "focus",
  "work",
  "habits",
  "learning",
  "design",
  "ambient",
  "attention",
  "productivity",
  "knowledge",
  "systems"
]);

function scoreCandidate(item: ReturnType<typeof listItemsWithSources>[number], profile: ReturnType<typeof buildTasteProfile>, randomnessPercent: number, backgroundFriendly: boolean): CandidateItem {
  const keywordSet = new Set([...item.tags, ...tokenize(`${item.title} ${item.description}`)]);
  const keywordAffinity = [...keywordSet].reduce(
    (sum, keyword) => sum + (profile.keywordWeights.get(keyword) ?? 0),
    0
  );
  const channelAffinity = profile.channelWeights.get(item.author) ?? 0;
  const durationPenalty =
    item.duration && profile.preferredDuration
      ? Math.abs(item.duration - profile.preferredDuration) / Math.max(profile.preferredDuration, 1)
      : 0.2;
  const coldStartOverlap = [...keywordSet].filter((keyword) => COLD_START_CORE_HINTS.has(keyword)).length;
  const isColdStart = profile.interactionCount === 0;

  const relevance = clamp(
    (keywordAffinity * 0.5 +
      channelAffinity * 1.2 +
      5 +
      (isColdStart ? coldStartOverlap * 0.8 : 0)) /
      10,
    0,
    1
  );
  const fatigue = profile.fatigueByItemId.get(item.id) ?? 0;
  const novelty = clamp(1 - fatigue * 0.18 - durationPenalty * 0.25, 0, 1);

  let quality = 0.65;
  const titleLower = item.title.toLowerCase();
  if (item.duration && item.duration >= 1200 && item.duration <= 3600) {
    quality += 0.12;
  }
  if (backgroundFriendly && item.duration && item.duration >= 1200) {
    quality += 0.08;
  }
  if (titleLower.includes("shocking") || titleLower.includes("won't believe")) {
    quality -= 0.25;
  }
  if (keywordSet.has("documentary") || keywordSet.has("lecture")) {
    quality += 0.08;
  }
  quality = clamp(quality, 0, 1);

  const overlap = [...keywordSet].filter((keyword) => (profile.keywordWeights.get(keyword) ?? 0) > 0).length;
  const serendipityBoost =
    (profile.serendipityWeights.get("adjacent") ?? 0) * 0.03 +
    (profile.serendipityWeights.get("orthogonal") ?? 0) * 0.02;

  let bucket: InjectionBucket = "core";
  if ((isColdStart && coldStartOverlap >= 2 && quality >= 0.55) || overlap >= 3 || relevance >= 0.65) {
    bucket = "core";
  } else if ((isColdStart && coldStartOverlap >= 1) || overlap >= 1) {
    bucket = "adjacent";
  } else if (quality >= 0.6) {
    bucket = "orthogonal";
  } else {
    bucket = "random";
  }

  const randomThreshold = clamp(randomnessPercent / 100, 0.05, 0.35);
  if (bucket === "core" && relevance < 0.55 && Math.random() < randomThreshold * 0.4) {
    bucket = "adjacent";
  }
  if (bucket === "orthogonal" && Math.random() < 0.08 + serendipityBoost) {
    bucket = "random";
  }

  const total = clamp(relevance * 0.5 + novelty * 0.25 + quality * 0.25 + serendipityBoost, 0, 1);
  const rationaleSeed = [
    channelAffinity > 0 ? `you've responded well to ${item.author}` : "",
    overlap > 0 ? `shares ${Math.min(overlap, 3)} topics with recent picks` : "",
    item.duration ? `${formatDuration(item.duration)} fits your work-session range` : "",
    fatigue > 1 ? "repeat exposure penalty applied" : ""
  ].filter(Boolean);

  return {
    ...item,
    keywordSet,
    scores: {
      relevance,
      novelty,
      quality,
      total
    },
    bucket,
    rationaleSeed
  };
}

function bucketTargets(length: number, randomnessPercent: number) {
  const injected = clamp(Math.round(length * (randomnessPercent / 100)), 1, Math.max(1, Math.floor(length * 0.3)));
  const core = length - injected;
  const adjacent = Math.max(1, Math.floor(injected * 0.5));
  const orthogonal = Math.max(0, Math.floor(injected * 0.3));
  const random = Math.max(0, injected - adjacent - orthogonal);
  return { core, adjacent, orthogonal, random };
}

function passesSequenceConstraints(queue: QueueEntry[], candidate: CandidateItem) {
  const last = queue.at(-1);
  if (last && last.author === candidate.author) {
    const recentSameAuthor = queue.slice(-1).filter((item) => item.author === candidate.author).length;
    if (recentSameAuthor >= 1) {
      return false;
    }
  }

  if (candidate.bucket === "core") {
    const recentCoreRun = queue
      .slice(-5)
      .reduce((count, item) => (item.bucket === "core" ? count + 1 : 0), 0);
    if (recentCoreRun >= 5) {
      return false;
    }
  }
  return true;
}

function hasLongform(queue: QueueEntry[]) {
  return queue.some((item) => (item.duration ?? 0) >= 1200 && (item.duration ?? 0) <= 3600);
}

function hasWeirdKnowledgeSeed(queue: QueueEntry[]) {
  return queue.some((item) => {
    const title = item.title.toLowerCase();
    return title.includes("lecture") || title.includes("documentary") || title.includes("knowledge");
  });
}

async function buildQueueEntries(candidates: CandidateItem[], length: number) {
  const prefs = getUserPrefs();
  const targets = bucketTargets(length, prefs.randomnessPercent);
  const selected: QueueEntry[] = [];
  const used = new Set<number>();

  const bucketOrder: InjectionBucket[] = ["core", "adjacent", "orthogonal", "random"];

  for (const bucket of bucketOrder) {
    const limit = targets[bucket];
    const pool = candidates
      .filter((candidate) => candidate.bucket === bucket)
      .sort((a, b) => b.scores.total - a.scores.total);

    for (const candidate of pool) {
      if (selected.length >= length) {
        break;
      }
      if (used.has(candidate.id) || !passesSequenceConstraints(selected, candidate)) {
        continue;
      }
      if (selected.filter((entry) => entry.bucket === bucket).length >= limit) {
        break;
      }

      const rationale = await ai.buildRationale({
        title: candidate.title,
        bucket: candidate.bucket,
        reasons: candidate.rationaleSeed,
        author: candidate.author
      });

      selected.push({
        itemId: candidate.id,
        title: candidate.title,
        provider: candidate.provider,
        url: candidate.url,
        sourceName: candidate.sourceName,
        author: candidate.author,
        duration: candidate.duration,
        bucket: candidate.bucket,
        rationale,
        score: candidate.scores.total
      });
      used.add(candidate.id);
    }
  }

  const remainder = candidates
    .filter((candidate) => !used.has(candidate.id))
    .sort((a, b) => b.scores.total - a.scores.total);

  for (const candidate of remainder) {
    if (selected.length >= length) {
      break;
    }
    if (!passesSequenceConstraints(selected, candidate)) {
      continue;
    }
    const rationale = await ai.buildRationale({
      title: candidate.title,
      bucket: candidate.bucket,
      reasons: candidate.rationaleSeed,
      author: candidate.author
    });
    selected.push({
      itemId: candidate.id,
      title: candidate.title,
      provider: candidate.provider,
      url: candidate.url,
      sourceName: candidate.sourceName,
      author: candidate.author,
      duration: candidate.duration,
      bucket: candidate.bucket,
      rationale,
      score: candidate.scores.total
    });
  }

  if (!hasLongform(selected)) {
    const longform = candidates.find(
      (candidate) =>
        !selected.some((item) => item.itemId === candidate.id) &&
        (candidate.duration ?? 0) >= 1200 &&
        (candidate.duration ?? 0) <= 3600
    );
    if (longform) {
      selected[selected.length - 1] = {
        itemId: longform.id,
        title: longform.title,
        provider: longform.provider,
        url: longform.url,
        sourceName: longform.sourceName,
        author: longform.author,
        duration: longform.duration,
        bucket: longform.bucket,
        rationale: "Added to guarantee one longform ambient option for work mode.",
        score: longform.scores.total
      };
    }
  }

  if (!hasWeirdKnowledgeSeed(selected)) {
    const weird = candidates.find((candidate) => {
      const text = `${candidate.title} ${candidate.description}`.toLowerCase();
      return text.includes("lecture") || text.includes("documentary") || text.includes("knowledge");
    });
    if (weird && !selected.some((item) => item.itemId === weird.id)) {
      selected[Math.max(0, selected.length - 2)] = {
        itemId: weird.id,
        title: weird.title,
        provider: weird.provider,
        url: weird.url,
        sourceName: weird.sourceName,
        author: weird.author,
        duration: weird.duration,
        bucket: weird.bucket,
        rationale: "Included as a weird-knowledge seed to keep the queue from collapsing into one lane.",
        score: weird.scores.total
      };
    }
  }

  return selected.slice(0, length);
}

export async function generateTodayQueue(): Promise<QueueGenerationResult> {
  const prefs = getUserPrefs();
  const profile = buildTasteProfile();
  const items = listItemsWithSources();
  const candidates = items
    .filter((item) => {
      if (item.source_type !== "curiosity_pool") {
        return true;
      }
      return item.source_config?.enabled === true;
    })
    .map((item) =>
      scoreCandidate(item, profile, prefs.randomnessPercent, prefs.backgroundFriendly)
    )
    .filter((candidate) => candidate.scores.quality >= 0.4);

  const queueItems = await buildQueueEntries(candidates, prefs.queueLength);
  const counts = queueItems.reduce(
    (acc, item) => {
      acc[item.bucket] += 1;
      return acc;
    },
    { core: 0, adjacent: 0, orthogonal: 0, random: 0 }
  );

  const briefing = `I queued ${queueItems.length} items for today: ${counts.core} core fits, ${counts.adjacent} adjacent stretches, ${counts.orthogonal} orthogonal seeds, and ${counts.random} bounded random picks. Longform and weird-knowledge slots were preserved so the queue stays useful instead of collapsing into repetition.`;

  const result = {
    date: isoDateDay(),
    briefing,
    items: queueItems
  };

  saveQueue(result.date, result);
  return result;
}
