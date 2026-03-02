export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function average(values: number[]) {
  if (!values.length) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function tokenize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

export function uniq<T>(values: T[]) {
  return [...new Set(values)];
}

export function isoDateDay(value = new Date()) {
  return value.toISOString().slice(0, 10);
}

export function formatDuration(seconds: number | null) {
  if (!seconds || seconds <= 0) {
    return "Unknown";
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

const STOP_WORDS = new Set([
  "about",
  "after",
  "because",
  "could",
  "their",
  "there",
  "these",
  "those",
  "while",
  "where",
  "which",
  "with",
  "your",
  "from",
  "that",
  "this",
  "into",
  "than",
  "have",
  "what",
  "when",
  "will",
  "just",
  "they",
  "them",
  "then",
  "also",
  "does",
  "were",
  "been"
]);
