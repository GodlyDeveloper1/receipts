# Receipts — did they actually call it?

> Someone on X just told you to long gold. Before you copy them, check their receipts.

Receipts takes a trading call (an X post link, or *trader + asset + direction*) and answers in one sentence, from Centaur data:

> "Peter Brandt has called Silver long 7 times. Of the 6 with a result, 2 were right. Average return −6.4% after 30 days. Last one: +9.1% 7 days later. Still holding it, +2.5% since entry."
>
> — a real answer from the live site, [try it](https://receipts-delta-black.vercel.app/check?trader=Peter+Brandt&asset=XAG&direction=long)

Below the answer: every matching past call with date, entry, outcome and a link to the original post. If the data can't answer, Receipts says so. It never guesses and never scrapes X.

**Live:** https://receipts-delta-black.vercel.app · **Data by [Centaur](https://centaur.io)**

**Live share cards** (generated from real Centaur data on every request):

![Check a call share card](https://receipts-delta-black.vercel.app/og/check?trader=Peter%20Brandt&asset=XAG&direction=long)
![Trader share card](https://receipts-delta-black.vercel.app/og/trader/1225)

## Features

| | |
|---|---|
| **Check a call** (`/check`) | One-sentence verdict + receipt of every matching call, with source posts. Paste an X link or type the call. |
| **Trader page** (`/t/:id`) | Win rate, calls tracked, right/scored, average return, record by asset, best and worst calls, open positions (entry vs now), recent-calls timeline. |
| **Leaderboard** (`/leaderboard`) | Top traders by win rate or return over 7 days, 30 days and all time, with a minimum-calls filter. |
| **Share cards** | Auto-generated OG images for every check (`/og/check`) and trader (`/og/trader/:id`), plus one-click "Post on X". Only public trader handles appear. |
| **Agent API** | `GET /api/check` returns the same verdict as JSON. Docs at `/agents.md` and `/llms.txt`. |

## Centaur endpoints used (REST v2)

Base URL `https://api.centaur.io/v2`, header `x-api-key`. All calls are server-side.

| Endpoint | Why |
|---|---|
| `GET /traders?search=` / `?traderIds=` | Resolve "Peter Brandt" or an X handle to a trader; names, avatars, profile links |
| `GET /assets?search=` / `?assetIds=` | Resolve "Gold"/"XAU" to an asset; asset names on trader pages |
| `GET /traders/stats?traderIds&assetIds&direction&startTime` | Centaur's own win rate, average return and scored count, for the headline and per-asset record |
| `GET /positions?traderIds&assetIds&directions&startTime` | Every past call with entry and 1D/7D/30D return |
| `GET /positions/open` | "Do they hold it now?" with current return since entry |
| `GET /events?positionIds&types=open` | Links each call to the `messageId` of the post that opened it |
| `GET /messages?ids=` / `?traderIds&sourcePlatforms=X` | Source post URL and text; also how a pasted X link is matched (handle → trader → their messages → the event that cites it) |
| `GET /traders/rankings?metric&timeBasedPerformanceWindow&minPositions&startTime` | Leaderboard |

**Definition of "right":** Centaur's win-rate rule — a positive return at the measurement window after the call. Receipts uses 30D when it has results, then 7D, then 1D, and always says which.

**History window:** Centaur's per-call list (`/positions`) can be limited to a rolling history window on a key, while `/traders/stats` covers all accessible history. Receipts uses the stats for totals and win rates, lists every call it can, and says so on the page when older calls can't be listed one by one.

**Rate limits:** Centaur's default allowance is 1,000 requests per hour per key. Every read goes through Next.js's data cache (15 min for history, 5 min for open positions, 1 h for directory lookups), and `/api/check` responses are CDN-cached, so repeated checks cost nothing.

## Run it locally (under 10 minutes)

Requirements: Node 20+ and a Centaur API key ([create one](https://app.centaur.io/settings/api-keys) after verifying your email).

```bash
git clone https://github.com/GodlyDeveloper1/receipts.git
cd receipts
npm install
cp .env.example .env.local      # then paste your key after CENTAUR_API_KEY=
npm run dev                      # http://localhost:3000
```

### Environment variables

| Name | Required | Notes |
|---|---|---|
| `CENTAUR_API_KEY` | yes | Server-only. Never exposed to the browser. |
| `SITE_URL` | no | Public URL for share/OG links. Auto-detected on Vercel. |

### Deploy

Push to GitHub, import the repo in Vercel, add `CENTAUR_API_KEY`, deploy. Vercel redeploys on every push.

## Agent API

```bash
curl "https://receipts-delta-black.vercel.app/api/check?trader=Peter%20Brandt&asset=XAG&direction=long"
# or match a post
curl "https://receipts-delta-black.vercel.app/api/check?url=https://x.com/PeterLBrandt/status/2125689147793043949"
```

```json
{
  "status": "ok",
  "sentence": "Peter Brandt has called Silver long 7 times. Of the 6 with a result, 2 were right. …",
  "trader": { "id": 1225, "name": "Peter Brandt", "handle": "PeterLBrandt" },
  "asset": { "name": "Silver", "symbol": "XAG" },
  "direction": "long",
  "record": { "calls": 7, "scored": 6, "right": 2, "avgReturn": -6.4, "window": "30D" },
  "holding": null,
  "calls": [{ "openAt": "…", "entry": 40.96, "outcome": { "window": "7D", "pct": 9.1, "right": true }, "source": { "url": "https://x.com/PeterLBrandt/status/…" } }]
}
```

Other statuses: `no_calls` (no record of that call), `unknown_trader`, `unknown_asset`, `url_unmatched` (404), `invalid` (400). Full guide: `/agents.md`.

## Stack

Next.js 16 (App Router, server components), TypeScript, `next/og` for share cards, lucide icons. No database: Centaur is the source of truth.

## Project structure

```
lib/centaur.ts     Centaur REST client (server-only, cached)
lib/check.ts       "Check a call" logic and the one-sentence answer
lib/trader.ts      Trader profile and leaderboard
app/check          Check-a-call page
app/t/[id]         Trader page
app/leaderboard    Leaderboard
app/og/*           Share-card images
app/api/check      Agent endpoint
app/agents.md, app/llms.txt   Agent docs
```

Not financial advice. Data by Centaur.
