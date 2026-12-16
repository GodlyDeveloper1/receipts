// Server-only Centaur REST v2 client. The API key never leaves the server.
import "server-only";

const BASE = "https://api.centaur.io/v2";
export const ALL_TIME_START = "2015-01-01T00:00:00Z";

export type Direction = "long" | "short";
export type Window = "1D" | "7D" | "30D";

export class CentaurError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

type Params = Record<string, string | number | undefined | null | (string | number)[]>;

async function get<T>(path: string, params: Params = {}, revalidate = 900): Promise<T> {
  const key = process.env.CENTAUR_API_KEY;
  if (!key) throw new CentaurError("CENTAUR_API_KEY is not set on the server.", 500, "NO_KEY");
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    qs.set(k, Array.isArray(v) ? v.join(",") : String(v));
  }
  const url = `${BASE}${path}${qs.size ? `?${qs}` : ""}`;
  const res = await fetch(url, {
    headers: { "x-api-key": key, accept: "application/json" },
    // Next.js data cache: identical reads are served from cache to stay well inside the hourly quota.
    next: { revalidate, tags: ["centaur"] },
  });
  if (!res.ok) {
    let code: string | undefined;
    let msg = `Centaur ${path} returned ${res.status}`;
    try {
      const j = await res.json();
      code = j?.error?.code ?? j?.code;
      if (j?.error?.message) msg = `${msg}: ${j.error.message}`;
    } catch {}
    throw new CentaurError(msg, res.status, code);
  }
  const j = await res.json();
  return j.data as T;
}

/* ---------- Types (subset of the v2 schema we use) ---------- */

export type Source = {
  platform: "X" | "TELEGRAM";
  displayName: string | null;
  handle: string | null;
  avatarUrl: string | null;
  profileUrl: string | null;
  audienceCount: number | null;
} | null;

export type Trader = { id: number; name: string; slug: string | null; avatarUrl: string | null; source: Source };
export type Asset = { id: number; name: string; symbol: string; slug: string | null; logoUrl: string | null; resolvedAssetClass?: string };

type Perf = { window: Window; status: string; returnPercentage: number | null } | null;
export type Position = {
  id: number;
  direction: Direction;
  openAt: string;
  openPrice: number | null;
  quoteSymbol: string | null;
  timeBasedPerformances: Partial<Record<Window, Perf>>;
  traderId: number;
  assetId: number;
};
export type OpenPosition = Omit<Position, "timeBasedPerformances"> & {
  currentPrice: number | null;
  currentReturnPercentage: number | null;
};
export type WindowStats = {
  window: Window;
  averageReturnPercentage: number | null;
  medianReturnPercentage: number | null;
  winRatePercentage: number | null;
  sharpeRatio: number | null;
  positionsCount: number;
  coverage: { sampledPositionsCount: number; scoredPositionsCount: number; ratio: number };
};
export type TraderStats = {
  traderId: number;
  source: Source;
  tags: { category: string; name: string }[];
  summary: {
    timeBasedPerformances: Partial<Record<Window, WindowStats>>;
    assetFocus: { assetId: number; positionsCount: number; sharePercentage: number }[];
    directionBias: { label: string; longCount: number; shortCount: number; longPercentage: number | null; shortPercentage: number | null };
  };
};
export type Message = {
  traderId: number;
  id: string;
  source: { platform: string; preview: { writtenAt: string; url: string | null; text: string | null } };
};
type Event = { id: number; type: string; direction: Direction; positionId: number; traderId: number; assetId: number; messageId: string | null; timeOfEvent: string };
type Page<T> = { results: T[]; meta: { hasMore: boolean; nextCursor: string | null } };

/* ---------- Resolution ---------- */

const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/^@/, "").replace(/[^a-z0-9]/g, "");

export async function resolveTrader(q: string): Promise<Trader | null> {
  const query = q.trim().replace(/^@/, "");
  if (!query) return null;
  if (/^\d+$/.test(query)) return getTrader(Number(query));
  const { results } = await get<Page<Trader>>("/traders", { search: query, limit: 10 }, 3600);
  if (!results.length) return null;
  const n = norm(query);
  return (
    results.find((t) => norm(t.source?.handle) === n) ??
    results.find((t) => norm(t.name) === n || norm(t.slug) === n || norm(t.source?.displayName) === n) ??
    results[0]
  );
}

export async function getTrader(id: number): Promise<Trader | null> {
  const { results } = await get<Page<Trader>>("/traders", { traderIds: id, limit: 1 }, 3600);
  return results[0] ?? null;
}

export async function getTraders(ids: number[]): Promise<Map<number, Trader>> {
  const m = new Map<number, Trader>();
  if (!ids.length) return m;
  const { results } = await get<Page<Trader>>("/traders", { traderIds: ids, limit: Math.min(200, ids.length) }, 3600);
  results.forEach((t) => m.set(t.id, t));
  return m;
}

export async function resolveAsset(q: string): Promise<Asset | null> {
  const query = q.trim().replace(/^\$/, "");
  if (!query) return null;
  const { results } = await get<Page<Asset>>("/assets", { search: query, limit: 10 }, 3600);
  if (!results.length) return null;
  const n = norm(query);
  return (
    results.find((a) => norm(a.symbol) === n) ??
    results.find((a) => norm(a.name) === n || norm(a.slug) === n) ??
    results[0]
  );
}

export async function getAssets(ids: number[]): Promise<Map<number, Asset>> {
  const m = new Map<number, Asset>();
  const uniq = [...new Set(ids)];
  if (!uniq.length) return m;
  const { results } = await get<Page<Asset>>("/assets", { assetIds: uniq, limit: Math.min(200, uniq.length) }, 3600);
  results.forEach((a) => m.set(a.id, a));
  return m;
}

/* ---------- Reads ---------- */

export async function traderStats(traderIds: number[], opts: { assetId?: number; direction?: Direction } = {}) {
  const data = await get<{ results: TraderStats[] }>("/traders/stats", {
    traderIds,
    assetIds: opts.assetId,
    direction: opts.direction,
    // No time bounds: Centaur stats then cover all accessible history.
  });
  return data.results;
}

export async function listPositions(
  traderId: number,
  opts: { assetId?: number; direction?: Direction; maxPages?: number } = {},
): Promise<Position[] & { from?: string | null }> {
  const out: Position[] & { from?: string | null } = [];
  let cursor: string | null = null;
  for (let i = 0; i < (opts.maxPages ?? 3); i++) {
    const page: Page<Position> = await get<Page<Position>>("/positions", {
      traderIds: traderId,
      assetIds: opts.assetId,
      directions: opts.direction,
      startTime: ALL_TIME_START,
      limit: 200,
      cursor: cursor ?? undefined,
    });
    out.push(...page.results);
    if (i === 0) out.from = (page.meta as { appliedTimeRange?: { startTime: string | null } }).appliedTimeRange?.startTime ?? null;
    if (!page.meta.hasMore || !page.meta.nextCursor) break;
    cursor = page.meta.nextCursor;
  }
  out.sort((a, b) => +new Date(b.openAt) - +new Date(a.openAt));
  return out;
}

export async function openPositions(traderId: number, opts: { assetId?: number; direction?: Direction } = {}) {
  const page = await get<Page<OpenPosition>>(
    "/positions/open",
    { traderIds: traderId, assetIds: opts.assetId, directions: opts.direction, limit: 200 },
    300,
  );
  return page.results;
}

export type SourcePost = { url: string | null; text: string | null; writtenAt: string; platform: string };

/** positionId -> the post that opened it (via open events -> messageId -> message). */
export async function sourcesFor(positionIds: number[]): Promise<Map<number, SourcePost>> {
  const out = new Map<number, SourcePost>();
  const ids = [...new Set(positionIds)].slice(0, 100);
  if (!ids.length) return out;
  const ev = await get<Page<Event>>("/events", {
    positionIds: ids,
    types: "open",
    startTime: ALL_TIME_START,
    limit: 200,
  });
  const byMsg = new Map<string, number>();
  for (const e of ev.results) if (e.messageId && !byMsg.has(e.messageId)) byMsg.set(e.messageId, e.positionId);
  if (!byMsg.size) return out;
  const msgs = await get<Page<Message>>("/messages", {
    ids: [...byMsg.keys()],
    startTime: ALL_TIME_START,
    limit: 200,
  });
  for (const m of msgs.results) {
    const pid = byMsg.get(m.id);
    if (pid !== undefined)
      out.set(pid, { url: m.source.preview.url, text: m.source.preview.text, writtenAt: m.source.preview.writtenAt, platform: m.source.platform });
  }
  return out;
}

export async function rankTraders(opts: {
  metric: "win_rate" | "avg_return";
  window: Window;
  minPositions: number;
  startTime?: string;
  limit?: number;
}) {
  return get<{
    results: {
      traderId: number;
      rank: number;
      metricValue: number | null;
      positionCount: number;
      directionBias: { label: string };
      timeBasedPerformance: { winRatePercentage: number | null; averageReturnPercentage: number | null; positionsCount: number; coverage?: { scoredPositionsCount: number } };
    }[];
  }>("/traders/rankings", {
    metric: opts.metric,
    timeBasedPerformanceWindow: opts.window,
    minPositions: opts.minPositions,
    startTime: opts.startTime,
    limit: opts.limit ?? 25,
  });
}

/** Match a pasted X post to a call in Centaur's data. Never touches X itself. */
export async function resolveFromXUrl(raw: string) {
  const m = raw.match(/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d+)/i);
  if (!m) return { ok: false as const, reason: "That doesn't look like an X post link (x.com/handle/status/123…)." };
  const [, handle, statusId] = m;
  const { results } = await get<Page<Trader>>("/traders", { search: handle, sourcePlatforms: "X", limit: 10 }, 3600);
  const trader = results.find((t) => norm(t.source?.handle) === norm(handle));
  if (!trader) return { ok: false as const, reason: `@${handle} isn't a trader Centaur tracks yet.`, handle };

  let msg: Message | undefined;
  let cursor: string | null = null;
  for (let i = 0; i < 5 && !msg; i++) {
    const page: Page<Message> = await get<Page<Message>>("/messages", {
      traderIds: trader.id,
      sourcePlatforms: "X",
      startTime: ALL_TIME_START,
      limit: 200,
      cursor: cursor ?? undefined,
    });
    const re = new RegExp(`/status(?:es)?/${statusId}(?:\\D|$)`);
    msg = page.results.find((x) => x.id === statusId || re.test(x.source.preview.url ?? ""));
    if (!page.meta.hasMore || !page.meta.nextCursor) break;
    cursor = page.meta.nextCursor;
  }
  if (!msg) return { ok: false as const, reason: `Centaur tracks @${handle}, but this post isn't one of their logged calls.`, trader };

  const t = new Date(msg.source.preview.writtenAt).getTime();
  const ev = await get<Page<Event>>("/events", {
    traderIds: trader.id,
    startTime: new Date(t - 86400000).toISOString(),
    endTime: new Date(t + 7 * 86400000).toISOString(),
    limit: 200,
  });
  const e = ev.results.find((x) => x.messageId === msg!.id);
  if (!e) return { ok: false as const, reason: "Centaur has this post, but no trade was extracted from it.", trader };
  const asset = (await getAssets([e.assetId])).get(e.assetId) ?? null;
  return {
    ok: true as const,
    trader,
    asset,
    direction: e.direction,
    post: { url: msg.source.preview.url, text: msg.source.preview.text, writtenAt: msg.source.preview.writtenAt },
  };
}

/* ---------- Helpers ---------- */

export const WINDOWS: Window[] = ["30D", "7D", "1D"];

export function positionReturn(p: Position): { window: Window; pct: number } | null {
  for (const w of WINDOWS) {
    const r = p.timeBasedPerformances?.[w];
    if (r && r.status === "ready" && r.returnPercentage !== null) return { window: w, pct: r.returnPercentage };
  }
  return null;
}

export function bestWindow(s: TraderStats | undefined): WindowStats | null {
  if (!s) return null;
  for (const w of WINDOWS) {
    const x = s.summary.timeBasedPerformances?.[w];
    if (x && x.winRatePercentage !== null && x.coverage?.scoredPositionsCount > 0) return x;
  }
  return null;
}

export const windowLabel = (w: Window) => (w === "30D" ? "30 days" : w === "7D" ? "7 days" : "1 day");
