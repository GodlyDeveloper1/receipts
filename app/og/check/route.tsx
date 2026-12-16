import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { checkCall } from "@/lib/check";
import { C, Frame, OG, ogFonts } from "@/lib/og";
import { pct } from "@/lib/format";

export const revalidate = 900;

export async function GET(req: NextRequest) {
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const fonts = await ogFonts();
  let r: Awaited<ReturnType<typeof checkCall>> | null = null;
  try { r = await checkCall(sp); } catch {}

  if (!r || (r.status !== "ok" && r.status !== "no_calls")) {
    return new ImageResponse(
      <Frame footer="receipts">
        <div style={{ fontSize: 84, letterSpacing: -3, lineHeight: 1 }}>Before you copy a call,</div>
        <div style={{ fontSize: 84, letterSpacing: -3, lineHeight: 1, color: C.acc }}>check the receipts.</div>
      </Frame>,
      { ...OG, fonts },
    );
  }

  const ok = r.status === "ok" && r.record.right !== null;
  const dirColor = r.direction === "long" ? C.acc : C.red;
  return new ImageResponse(
    <Frame footer={`${r.trader.source?.handle ? "@" + r.trader.source.handle : r.trader.name} · ${r.asset.symbol || r.asset.name} ${r.direction}`}>
      <div style={{ display: "flex", gap: 12, fontFamily: "JB", fontSize: 24 }}>
        <span style={{ background: dirColor, color: "#000", padding: "4px 14px", borderRadius: 99 }}>{r.direction.toUpperCase()}</span>
        <span style={{ border: `1px solid ${C.line}`, padding: "4px 14px", borderRadius: 99 }}>{r.asset.symbol || r.asset.name}</span>
      </div>
      <div style={{ display: "flex", fontSize: 46, marginTop: 26, color: C.mute }}>{r.trader.name}</div>
      {ok ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, letterSpacing: -3, lineHeight: 1.04, display: "flex" }}>
            Called {r.asset.name} {r.direction} {r.record.calls} {r.record.calls === 1 ? "time" : "times"}.
          </div>
          <div style={{ fontSize: 76, letterSpacing: -3, lineHeight: 1.04, display: "flex", color: (r.record.winRate ?? 0) >= 50 ? C.acc : C.red }}>
            Right {r.record.right}{r.record.scored !== r.record.calls ? ` of ${r.record.scored}` : ""}.
          </div>
          <div style={{ display: "flex", fontFamily: "JB", fontSize: 26, color: C.mute, marginTop: 20 }}>
            avg {pct(r.record.avgReturn)} after {r.record.window?.replace("D", " days")}{r.holding ? ` · holding now ${pct(r.holding.currentReturn)}` : ""}
          </div>
        </div>
      ) : (
        <div style={{ fontSize: 80, letterSpacing: -3, lineHeight: 1.05, display: "flex" }}>
          {r.status === "no_calls" ? `No receipts on ${r.asset.name} ${r.direction}.` : "No scored results yet."}
        </div>
      )}
    </Frame>,
    { ...OG, fonts },
  );
}
