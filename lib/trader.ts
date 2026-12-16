import "server-only";
import {
  type Window,
  ALL_TIME_START,
  bestWindow,
  getAssets,
  getTrader,
  getTraders,
  listPositions,
  openPositions,
  positionReturn,
  rankTraders,
  sourcesFor,
  traderStats,
} from "./centaur";

export async function traderProfile(id: number) {
  const trader = await getTrader(id);
  if (!trader) return null;
  const [stats, positions, open] = await Promise.all([
    traderStats([id]).then((r) => r[0]),
    listPositions(id, { maxPages: 3 }),
    openPositions(id),
  ]);
  const ws = bestWindow(stats);

  // Per-asset record: Centaur stats filtered to each of the trader's top assets.
  const focus = (stats?.summary.assetFocus ?? []).slice(0, 5);
  const perAsset = await Promise.all(
    focus.map(async (f) => {
      const s = (await traderStats([id], { assetId: f.assetId }).catch(() => []))[0];
      const w = bestWindow(s);
      const scored = w?.coverage.scoredPositionsCount ?? 0;
      return {
        assetId: f.assetId,
        calls: f.positionsCount,
        scored,
        right: w && w.winRatePercentage !== null ? Math.round((w.winRatePercentage / 100) * scored) : null,
        winRate: w?.winRatePercentage ?? null,
        avgReturn: w?.averageReturnPercentage ?? null,
      };
    }),
  );

  const scoredPositions = positions
    .map((p) => ({ p, r: positionReturn(p) }))
    .filter((x): x is { p: (typeof positions)[number]; r: { window: Window; pct: number } } => !!x.r);
  const sorted = [...scoredPositions].sort((a, b) => b.r.pct - a.r.pct);
  const best = sorted.slice(0, 3);
  const worst = sorted.slice(-3).reverse().filter((x) => !best.includes(x));
  const recent = positions.slice(0, 12);

  const assetIds = [...positions.map((p) => p.assetId), ...open.map((o) => o.assetId), ...focus.map((f) => f.assetId)];
  const [assets, sources] = await Promise.all([
    getAssets(assetIds.slice(0, 200)),
    sourcesFor([...best, ...worst].map((x) => x.p.id).concat(recent.map((p) => p.id))).catch(() => new Map()),
  ]);

  return { trader, stats, ws, perAsset, best, worst, recent, open, assets, sources, total: positions.length };
}

export type Period = "7d" | "30d" | "all";
export const PERIODS: Record<Period, { label: string; window: Window; days: number | null }> = {
  "7d": { label: "7 days", window: "1D", days: 7 },
  "30d": { label: "30 days", window: "7D", days: 30 },
  all: { label: "All time", window: "30D", days: null },
};

export async function leaderboard(opts: { metric: "win_rate" | "avg_return"; period: Period; min: number; limit?: number }) {
  const P = PERIODS[opts.period];
  const startTime = P.days ? new Date(Date.now() - P.days * 86400000).toISOString().slice(0, 13) + ":00:00Z" : ALL_TIME_START;
  const data = await rankTraders({ metric: opts.metric, window: P.window, minPositions: opts.min, startTime, limit: opts.limit ?? 25 });
  const traders = await getTraders(data.results.map((r) => r.traderId));
  return data.results
    .filter((r) => r.metricValue !== null)
    .map((r) => ({ ...r, trader: traders.get(r.traderId) ?? null }));
}

/** Real example calls for the home page: top-ranked traders with their main asset and bias. */
export async function exampleCalls() {
  const rows = await leaderboard({ metric: "win_rate", period: "all", min: 10, limit: 8 });
  const ids = rows.map((r) => r.traderId);
  if (!ids.length) return { rows, examples: [] as { trader: string; asset: string; direction: string }[] };
  const stats = await traderStats(ids);
  const assets = await getAssets(stats.map((s) => s.summary.assetFocus[0]?.assetId).filter(Boolean) as number[]);
  const examples = stats
    .map((s) => {
      const t = rows.find((r) => r.traderId === s.traderId)?.trader;
      const a = assets.get(s.summary.assetFocus[0]?.assetId);
      const dir = s.summary.directionBias.label === "short" ? "short" : "long";
      return t && a ? { trader: t.name, asset: a.symbol || a.name, direction: dir } : null;
    })
    .filter((x): x is { trader: string; asset: string; direction: string } => !!x)
    .slice(0, 4);
  return { rows, examples };
}
