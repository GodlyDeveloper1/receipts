import "server-only";
import {
  type Asset,
  type Direction,
  type Trader,
  bestWindow,
  listPositions,
  openPositions,
  positionReturn,
  resolveAsset,
  resolveFromXUrl,
  resolveTrader,
  sourcesFor,
  traderStats,
  windowLabel,
} from "./centaur";
import { pct } from "./format";

export type CheckInput = { url?: string; trader?: string; asset?: string; direction?: string };

export type Call = {
  positionId: number;
  openAt: string;
  direction: Direction;
  entry: number | null;
  quote: string | null;
  outcome: { window: string; pct: number; right: boolean } | null;
  source: { url: string | null; text: string | null } | null;
};

export type CheckResult =
  | { status: "invalid" | "unknown_trader" | "unknown_asset" | "url_unmatched"; message: string; trader?: Trader | null }
  | {
      status: "no_calls" | "ok";
      sentence: string;
      trader: Trader;
      asset: Asset;
      direction: Direction;
      fromPost: { url: string | null; text: string | null; writtenAt: string } | null;
      record: {
        calls: number;
        listed?: number;
        listedFrom?: string | null;
        scored: number;
        right: number | null;
        winRate: number | null;
        avgReturn: number | null;
        window: string | null;
      };
      last: Call | null;
      holding: { entry: number | null; currentReturn: number | null; openAt: string } | null;
      calls: Call[];
    };

export async function checkCall(input: CheckInput): Promise<CheckResult> {
  let trader: Trader | null = null;
  let asset: Asset | null = null;
  let direction: Direction | null = null;
  let fromPost: { url: string | null; text: string | null; writtenAt: string } | null = null;

  if (input.url?.trim()) {
    const r = await resolveFromXUrl(input.url.trim());
    if (r.ok) {
      trader = r.trader;
      asset = r.asset;
      direction = r.direction;
      fromPost = r.post;
    } else if (!input.trader || !input.asset) {
      return { status: "url_unmatched", message: `${r.reason} Type the trader, asset and direction instead.`, trader: "trader" in r ? r.trader : null };
    }
  }

  if (!trader || !asset || !direction) {
    const d = (input.direction ?? "").toLowerCase().trim();
    if (!input.trader?.trim() || !input.asset?.trim() || !["long", "short", "buy", "sell", "bull", "bear"].includes(d))
      return { status: "invalid", message: "Give a trader, an asset and a direction (long or short)." };
    direction = d === "long" || d === "buy" || d === "bull" ? "long" : "short";
    [trader, asset] = await Promise.all([resolveTrader(input.trader), resolveAsset(input.asset)]);
    if (!trader) return { status: "unknown_trader", message: `Centaur doesn't track a trader called "${input.trader.trim()}". Check the spelling or try their X handle.` };
    if (!asset) return { status: "unknown_asset", message: `Centaur has no asset matching "${input.asset.trim()}". Try the ticker, like BTC or XAU.`, trader };
  }

  const [positions, stats, open] = await Promise.all([
    listPositions(trader.id, { assetId: asset.id, direction }),
    traderStats([trader.id], { assetId: asset.id, direction }),
    openPositions(trader.id, { assetId: asset.id, direction }),
  ]);

  const name = trader.name;
  const dir = direction;
  const ws = bestWindow(stats[0]);
  // Centaur's stats cover all accessible history; the position list can be limited to a rolling window.
  const total = Math.max(ws?.positionsCount ?? 0, stats[0]?.summary.timeBasedPerformances?.["1D"]?.positionsCount ?? 0, positions.length);
  if (!total) {
    return {
      status: "no_calls",
      sentence: `Centaur has no record of ${name} calling ${asset.name} ${dir}. No receipts, so there's nothing to verify.`,
      trader, asset, direction, fromPost,
      record: { calls: 0, scored: 0, right: null, winRate: null, avgReturn: null, window: null },
      last: null, holding: null, calls: [],
    };
  }

  const sources = await sourcesFor(positions.slice(0, 100).map((p) => p.id)).catch(() => new Map());

  const calls: Call[] = positions.map((p) => {
    const r = positionReturn(p);
    const s = sources.get(p.id);
    return {
      positionId: p.id,
      openAt: p.openAt,
      direction: p.direction,
      entry: p.openPrice,
      quote: p.quoteSymbol,
      outcome: r ? { window: r.window, pct: r.pct, right: r.pct > 0 } : null,
      source: s ? { url: s.url, text: s.text } : null,
    };
  });

  const scored = ws?.coverage.scoredPositionsCount ?? 0;
  const right = ws && ws.winRatePercentage !== null ? Math.round((ws.winRatePercentage / 100) * scored) : null;
  const lastScored = calls.find((c) => c.outcome);
  const hold = open.sort((a, b) => +new Date(b.openAt) - +new Date(a.openAt))[0];

  const n = total;
  const parts: string[] = [];
  parts.push(`${name} has called ${asset.name} ${dir} ${n} ${n === 1 ? "time" : "times"}.`);
  if (ws && right !== null) {
    parts.push(
      scored === n
        ? `${right} ${right === 1 ? "was" : "were"} right.`
        : `Of the ${scored} with a result, ${right} ${right === 1 ? "was" : "were"} right.`,
    );
    if (ws.averageReturnPercentage !== null) parts.push(`Average return ${pct(ws.averageReturnPercentage)} after ${windowLabel(ws.window)}.`);
  } else {
    parts.push("None have a measurable result yet.");
  }
  if (lastScored?.outcome && calls.length) parts.push(`Last one: ${pct(lastScored.outcome.pct)} ${windowLabel(lastScored.outcome.window as never)} later.`);
  if (hold) parts.push(`Still holding it${hold.currentReturnPercentage !== null ? `, ${pct(hold.currentReturnPercentage)} since entry` : ""}.`);
  else parts.push("Not holding it now.");

  return {
    status: "ok",
    sentence: parts.join(" "),
    trader, asset, direction, fromPost,
    record: {
      calls: n,
      listed: calls.length,
      listedFrom: positions.from ?? null,
      scored,
      right,
      winRate: ws?.winRatePercentage ?? null,
      avgReturn: ws?.averageReturnPercentage ?? null,
      window: ws?.window ?? null,
    },
    last: lastScored ?? null,
    holding: hold ? { entry: hold.openPrice, currentReturn: hold.currentReturnPercentage, openAt: hold.openAt } : null,
    calls,
  };
}
