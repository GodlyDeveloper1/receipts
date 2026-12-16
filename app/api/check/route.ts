import { NextRequest, NextResponse } from "next/server";
import { checkCall } from "@/lib/check";

export const revalidate = 900;

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, OPTIONS" };

export function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

/**
 * GET /api/check?trader=&asset=&direction=   (or ?url=<x.com post>)
 * Verifies a trading call against the trader's history in Centaur's data.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const input = {
    url: sp.get("url") ?? undefined,
    trader: sp.get("trader") ?? undefined,
    asset: sp.get("asset") ?? undefined,
    direction: sp.get("direction") ?? undefined,
  };
  try {
    const r = await checkCall(input);
    const code = r.status === "invalid" ? 400 : r.status === "ok" || r.status === "no_calls" ? 200 : 404;
    const body =
      r.status === "ok" || r.status === "no_calls"
        ? {
            status: r.status,
            sentence: r.sentence,
            trader: { id: r.trader.id, name: r.trader.name, handle: r.trader.source?.handle ?? null, profileUrl: r.trader.source?.profileUrl ?? null },
            asset: { id: r.asset.id, name: r.asset.name, symbol: r.asset.symbol },
            direction: r.direction,
            record: r.record,
            last: r.last,
            holding: r.holding,
            calls: r.calls,
            matchedPost: r.fromPost,
            definitions: { right: "Positive return at the measurement window (30D, else 7D, else 1D) after the call, per Centaur." },
            source: "Data by Centaur (centaur.io)",
          }
        : { status: r.status, message: "message" in r ? r.message : "", source: "Data by Centaur (centaur.io)" };
    return NextResponse.json(body, {
      status: code,
      headers: { ...CORS, "cache-control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (e) {
    const err = e as { status?: number };
    const status = err.status === 429 ? 429 : 502;
    return NextResponse.json(
      { status: "error", message: status === 429 ? "Upstream rate limit reached; retry shortly." : "Centaur data unavailable; retry shortly." },
      { status, headers: CORS },
    );
  }
}
