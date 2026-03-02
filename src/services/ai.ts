import { clamp, tokenize, uniq } from "../lib/utils";

export interface AiAdapter {
  summarize(description: string, title: string): Promise<string>;
  extractTopics(title: string, description: string, tags: string[]): Promise<string[]>;
  buildRationale(input: {
    title: string;
    bucket: string;
    reasons: string[];
    author: string;
  }): Promise<string>;
}

class StubAiAdapter implements AiAdapter {
  async summarize(description: string, title: string) {
    const text = `${title}. ${description}`.trim();
    return text.slice(0, 220);
  }

  async extractTopics(title: string, description: string, tags: string[]) {
    return uniq([...tags, ...tokenize(`${title} ${description}`)]).slice(0, 8);
  }

  async buildRationale(input: { title: string; bucket: string; reasons: string[]; author: string }) {
    const reason = input.reasons.filter(Boolean).slice(0, 2).join("; ");
    return `${input.bucket.toUpperCase()}: ${reason || `Fits your recent ${input.author} pattern`}.`;
  }
}

class LmStudioAdapter implements AiAdapter {
  constructor(private readonly baseUrl: string, private readonly model: string) {}

  private async chat(prompt: string) {
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are a precise local assistant for a media broker app. Stay factual, concise, and avoid marketing language."
          },
          {
            role: "user",
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`LM Studio request failed with ${response.status}`);
    }
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return payload.choices?.[0]?.message?.content?.trim() || "";
  }

  async summarize(description: string, title: string) {
    return this.chat(
      `Summarize this media item in one factual sentence.\nTitle: ${title}\nDescription: ${description}`
    );
  }

  async extractTopics(title: string, description: string, tags: string[]) {
    const raw = await this.chat(
      `Return a comma-separated list of 6 concise topics.\nTitle: ${title}\nDescription: ${description}\nTags: ${tags.join(", ")}`
    );
    return uniq(raw.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean)).slice(0, 8);
  }

  async buildRationale(input: { title: string; bucket: string; reasons: string[]; author: string }) {
    const raw = await this.chat(
      `Write one sentence for a daily queue rationale. Bucket=${input.bucket}. Title=${input.title}. Author=${input.author}. Reasons=${input.reasons.join("; ")}.`
    );
    return raw.slice(0, clamp(raw.length, 0, 180));
  }
}

export function createAiAdapter(): AiAdapter {
  const baseUrl = process.env.LM_STUDIO_BASE_URL;
  const model = process.env.LM_STUDIO_MODEL;
  if (baseUrl && model) {
    const normalizedBaseUrl = `${baseUrl.replace(/\/+$/, "").replace(/\/v1$/, "")}/v1`;
    return new LmStudioAdapter(normalizedBaseUrl, model);
  }
  return new StubAiAdapter();
}
