const state = {
  queue: null,
  sources: [],
  stats: null,
  currentIndex: 0
};

const briefingEl = document.getElementById("briefing");
const queueListEl = document.getElementById("queue-list");
const queueSummaryEl = document.getElementById("queue-summary");
const nextCardEl = document.getElementById("next-card");
const sourceListEl = document.getElementById("source-list");
const sourceCountEl = document.getElementById("source-count");
const statsGridEl = document.getElementById("stats-grid");
const randomnessInput = document.getElementById("randomness-input");
const randomnessValue = document.getElementById("randomness-value");
const backgroundInput = document.getElementById("background-input");
const lengthInput = document.getElementById("length-input");
const lengthValue = document.getElementById("length-value");
const nextButton = document.getElementById("next-button");
const regenerateButton = document.getElementById("regenerate-button");
const sourceForm = document.getElementById("source-form");
const queueItemTemplate = document.getElementById("queue-item-template");

function formatDuration(seconds) {
  if (!seconds) {
    return "Unknown";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      "Content-Type": "application/json"
    },
    ...options
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({ error: "Request failed" }));
    throw new Error(payload.error || `Request failed: ${response.status}`);
  }
  return response.json();
}

async function trackInteraction(itemId, eventType, context = {}) {
  await api("/api/interactions", {
    method: "POST",
    body: JSON.stringify({
      itemId,
      eventType,
      context
    })
  });
  await loadStats();
}

function renderQueue() {
  queueListEl.innerHTML = "";
  const items = state.queue?.items || [];
  queueSummaryEl.textContent = `${items.length} items`;
  briefingEl.textContent = state.queue?.briefing || "No queue generated yet.";
  nextCardEl.innerHTML = items[state.currentIndex]
    ? `<strong>${items[state.currentIndex].title}</strong><p>${items[state.currentIndex].rationale}</p>`
    : "<strong>No next item</strong>";

  for (const item of items) {
    const fragment = queueItemTemplate.content.cloneNode(true);
    const article = fragment.querySelector(".queue-item");
    const bucket = article.querySelector(".bucket");
    const source = article.querySelector(".source");
    const duration = article.querySelector(".duration");
    const title = article.querySelector(".title");
    const rationale = article.querySelector(".rationale");
    const playLink = article.querySelector(".play-link");
    bucket.textContent = item.bucket;
    bucket.classList.add(item.bucket);
    source.textContent = `${item.sourceName} / ${item.author}`;
    duration.textContent = formatDuration(item.duration);
    title.textContent = item.title;
    rationale.textContent = item.rationale;
    playLink.href = item.url;
    playLink.addEventListener("click", async () => {
      await trackInteraction(item.itemId, "launched", { bucket: item.bucket });
    });
    article.querySelectorAll("button[data-event]").forEach((button) => {
      button.addEventListener("click", async () => {
        await trackInteraction(item.itemId, button.dataset.event, { bucket: item.bucket });
      });
    });
    queueListEl.appendChild(fragment);
  }
}

function renderSources() {
  sourceListEl.innerHTML = "";
  sourceCountEl.textContent = String(state.sources.length);
  for (const source of state.sources) {
    const row = document.createElement("div");
    row.className = "source-row";
    row.innerHTML = `<strong>${source.name}</strong><span>${source.type}</span>`;
    sourceListEl.appendChild(row);
  }
}

function renderStats() {
  statsGridEl.innerHTML = "";
  if (!state.stats) {
    return;
  }
  const cards = [
    { label: "Sources", value: state.stats.totalSources },
    { label: "Items", value: state.stats.totalItems },
    { label: "Interactions", value: state.stats.totalInteractions },
    { label: "Core today", value: state.stats.byBucket.core },
    { label: "Adjacent today", value: state.stats.byBucket.adjacent },
    { label: "Orthogonal today", value: state.stats.byBucket.orthogonal }
  ];
  for (const card of cards.concat(state.stats.recentSignals)) {
    const row = document.createElement("div");
    row.className = "stat-row";
    row.innerHTML = `<strong>${card.label}</strong><span>${card.value}</span>`;
    statsGridEl.appendChild(row);
  }
}

async function loadQueue() {
  const payload = await api("/api/queue/today");
  state.queue = payload.queue;
  renderQueue();
}

async function loadSources() {
  const payload = await api("/api/sources");
  state.sources = payload.sources;
  renderSources();
}

async function loadStats() {
  state.stats = await api("/api/stats");
  renderStats();
}

async function regenerateQueue() {
  const payload = await api("/api/queue/generate", {
    method: "POST",
    body: JSON.stringify({
      randomnessPercent: Number(randomnessInput.value),
      backgroundFriendly: backgroundInput.checked,
      queueLength: Number(lengthInput.value)
    })
  });
  state.queue = payload.queue;
  state.currentIndex = 0;
  renderQueue();
  await loadStats();
}

nextButton.addEventListener("click", async () => {
  const item = state.queue?.items?.[state.currentIndex];
  if (!item) {
    return;
  }
  await trackInteraction(item.itemId, "launched", { bucket: item.bucket, mode: "background" });
  window.open(item.url, "_blank", "noopener,noreferrer");
  state.currentIndex = Math.min(state.currentIndex + 1, state.queue.items.length - 1);
  renderQueue();
});

regenerateButton.addEventListener("click", regenerateQueue);

randomnessInput.addEventListener("input", () => {
  randomnessValue.textContent = `${randomnessInput.value}%`;
});

lengthInput.addEventListener("input", () => {
  lengthValue.textContent = `${lengthInput.value} items`;
});

sourceForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = document.getElementById("source-name").value.trim();
  const type = document.getElementById("source-type").value;
  const sourceUrl = document.getElementById("source-url").value.trim();
  const config =
    type === "watch_later"
      ? { urls: sourceUrl.split("\n").map((value) => value.trim()).filter(Boolean) }
      : { url: sourceUrl };

  await api("/api/sources", {
    method: "POST",
    body: JSON.stringify({ name, type, config })
  });
  sourceForm.reset();
  randomnessValue.textContent = `${randomnessInput.value}%`;
  lengthValue.textContent = `${lengthInput.value} items`;
  await Promise.all([loadSources(), loadQueue(), loadStats()]);
});

await Promise.all([loadQueue(), loadSources(), loadStats()]);
