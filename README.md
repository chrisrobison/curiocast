# CurioCast

CurioCast is a local-first media broker for a healthier brain diet. It does not replace YouTube, podcast apps, or article sites. Instead, it pulls metadata from feeds you choose, learns lightweight preferences locally in SQLite, generates a daily queue with controlled entropy injection, and opens each item in the original provider when you want to consume it.

## Philosophy

- Personalization should stay on your machine unless you explicitly choose otherwise.
- A healthy media diet is not only "more of what already works." CurioCast keeps most of the queue familiar, then injects a bounded amount of adjacent, orthogonal, and random content that still clears minimum quality filters.
- The app is a broker, not a host. No DRM bypassing, no restreaming, no ad interference.

## Recommendation model

The MVP uses a rules-based taste model by default:

- It learns from local interactions such as launched, completed, liked, disliked, skipped, and saved.
- It builds channel affinity, keyword affinity, preferred duration, repetition fatigue, and serendipity memory.
- It scores each candidate on relevance, novelty, and quality.
- It assembles a queue with hard constraints:
  - mostly core-fit items
  - 10-20% injected content based on your randomness setting
  - no channel monopolies
  - at least one longform ambient option per day
  - at least one weird-knowledge seed per day

If `LM_STUDIO_BASE_URL` and `LM_STUDIO_MODEL` are set, CurioCast will call a local OpenAI-compatible endpoint for short summaries and rationale text. If not, it falls back to the rules-only adapter.

## Included sources

The app seeds itself with a few public feeds and local sample items so it works immediately:

- NPR Life Kit
- 99% Invisible
- Aeon Essays
- Crash Course YouTube feed
- Watch Later placeholder
- Curiosity Pool stub for a future shared randomness connector

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:4311](http://localhost:4311).

Production-style run:

```bash
npm run build
npm start
```

The SQLite database is stored at `data/curiocast.db`.

## API

- `GET /api/sources`
- `POST /api/sources`
- `GET /api/queue/today`
- `POST /api/queue/generate`
- `POST /api/interactions`
- `GET /api/stats`

## Adding sources

From the UI, add:

- RSS/article feeds with a feed URL
- podcast feeds with an RSS URL
- YouTube feeds using the public XML feed URL for a channel or playlist
- watch-later URLs by pasting one URL per line

CurioCast will store only metadata and local interaction history. Playback still happens in the original provider.
