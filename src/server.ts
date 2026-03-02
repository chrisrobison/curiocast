import express from "express";
import path from "node:path";
import { getDb } from "./db/database";
import { refreshSources } from "./services/connectors";
import { createSource, listSources } from "./repositories/sourceRepository";
import { createInteraction } from "./repositories/interactionRepository";
import { generateTodayQueue } from "./services/queueService";
import { getQueueByDate } from "./repositories/queueRepository";
import { getStats } from "./services/statsService";
import { isoDateDay } from "./lib/utils";
import { updatePrefs } from "./services/preferencesService";

getDb();

const app = express();
const port = Number(process.env.PORT || 4311);
const frontendDir = path.resolve(__dirname, "../frontend/src");

app.use(express.json());
app.use("/assets", express.static(frontendDir));

const routes = {
  sources: ["/api/sources", "/sources"],
  generateQueue: ["/api/queue/generate", "/queue/generate"],
  todayQueue: ["/api/queue/today", "/queue/today"],
  interactions: ["/api/interactions", "/interactions"],
  stats: ["/api/stats", "/stats"]
};

app.get(routes.sources, (_req, res) => {
  res.json({ sources: listSources().map((source) => ({ ...source, config: JSON.parse(source.config_json) })) });
});

app.post(routes.sources, async (req, res) => {
  const { type, name, config } = req.body ?? {};
  if (!type || !name || typeof config !== "object") {
    res.status(400).json({ error: "type, name, and config are required" });
    return;
  }
  try {
    const source = createSource({ type, name, config });
    await refreshSources();
    res.status(201).json({ source: { ...source, config: JSON.parse(source.config_json) } });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Failed to create source" });
  }
});

app.post(routes.generateQueue, async (req, res) => {
  const { randomnessPercent, backgroundFriendly, queueLength } = req.body ?? {};
  updatePrefs({
    randomnessPercent:
      typeof randomnessPercent === "number" ? Math.max(5, Math.min(30, randomnessPercent)) : undefined,
    backgroundFriendly:
      typeof backgroundFriendly === "boolean" ? backgroundFriendly : undefined,
    queueLength: typeof queueLength === "number" ? Math.max(6, Math.min(20, queueLength)) : undefined
  });
  const refreshSummary = await refreshSources();
  const queue = await generateTodayQueue();
  res.json({ queue, refreshSummary });
});

app.get(routes.todayQueue, async (_req, res) => {
  const date = isoDateDay();
  let queue = getQueueByDate(date);
  if (!queue) {
    queue = await generateTodayQueue();
  }
  res.json({ queue });
});

app.post(routes.interactions, (req, res) => {
  const { itemId, eventType, context } = req.body ?? {};
  if (!itemId || !eventType) {
    res.status(400).json({ error: "itemId and eventType are required" });
    return;
  }
  const interaction = createInteraction({
    itemId: Number(itemId),
    eventType,
    context: typeof context === "object" ? context : {}
  });
  res.status(201).json({ interaction });
});

app.get(routes.stats, (_req, res) => {
  res.json(getStats());
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendDir, "index.html"));
});

app.listen(port, () => {
  console.log(`CurioCast running at http://localhost:${port}`);
});
