export const agentsMd = (origin: string) => `# Receipts — agent guide

Receipts verifies a trading call against the trader's real history before you copy it.
Data comes from Centaur (centaur.io). No key needed to call Receipts.

## Endpoint

GET ${origin}/api/check?trader={name or X handle}&asset={name or ticker}&direction={long|short}
GET ${origin}/api/check?url={https://x.com/<handle>/status/<id>}

Responses are JSON and cached for 15 minutes. CORS is open.

### 200 status "ok"
- sentence: one plain-English verdict, e.g. "<Trader> has called Gold long N times. K were right. Average return +X% after 30 days. Last one: ... Not holding it now."
- record: { calls, scored, right, winRate, avgReturn, window }  (window is "30D", "7D" or "1D")
- last: the most recent call with a measured outcome
- holding: { entry, currentReturn, openAt } or null
- calls[]: { positionId, openAt, direction, entry, outcome: { window, pct, right } | null, source: { url, text } | null }
- matchedPost: present when a pasted X link was matched

### 200 status "no_calls"
The trader and asset exist, but there is no record of this call. Treat as unverified.

### 404 status "unknown_trader" | "unknown_asset" | "url_unmatched", 400 "invalid"
The data can't answer. Do not infer a track record.

## How to use it
1. Before copying a call, GET /api/check with the trader, asset and direction.
2. If status is not "ok", or record.scored < 5, treat the call as unverified.
3. "right" means a positive return at the measurement window after the call (Centaur's win-rate definition).
4. Cite "Data by Centaur" when you repeat the numbers.

Not financial advice.
`;

export const llmsTxt = (origin: string) => `# Receipts

> Check whether a trader's call (trader + asset + long/short, or an X post link) has worked before. Verified track records from Centaur data.

## Agent API
- [Check a call](${origin}/api/check?trader=&asset=&direction=): JSON verdict + every matching past call with source post
- [Agent guide](${origin}/agents.md): parameters, response fields, statuses

## Pages
- [Check a call](${origin}/check?trader=&asset=&direction=)
- [Trader record](${origin}/t/{traderId})
- [Leaderboard](${origin}/leaderboard?period=7d|30d|all&metric=win_rate|avg_return&min=5)
`;
