import { ImageResponse } from "next/og";
import { bestWindow, getTrader, traderStats } from "@/lib/centaur";
import { C, Frame, OG, ogFonts } from "@/lib/og";
import { pct } from "@/lib/format";

export const revalidate = 900;

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fonts = await ogFonts();
  const [t, s] = await Promise.all([
    getTrader(Number(id)).catch(() => null),
    traderStats([Number(id)]).then((x) => x[0]).catch(() => undefined),
  ]);
  const w = bestWindow(s);
  const scored = w?.coverage.scoredPositionsCount ?? 0;
  const right = w?.winRatePercentage != null ? Math.round((w.winRatePercentage / 100) * scored) : null;

  return new ImageResponse(
    <Frame footer={t?.source?.handle ? `@${t.source.handle}` : "verified track record"}>
      <div style={{ fontSize: 40, color: C.mute }}>Verified track record</div>
      <div style={{ fontSize: 104, letterSpacing: -4, lineHeight: 1, display: "flex" }}>{t?.name ?? "Unknown trader"}</div>
      {right !== null && w ? (
        <div style={{ display: "flex", gap: 18, marginTop: 36 }}>
          {[
            { k: "RIGHT", v: `${right}/${scored}`, c: C.acc },
            { k: "WIN RATE", v: `${w.winRatePercentage!.toFixed(0)}%`, c: C.paper },
            { k: `AVG · ${w.window}`, v: pct(w.averageReturnPercentage), c: (w.averageReturnPercentage ?? 0) >= 0 ? C.acc : C.red },
          ].map((x) => (
            <div key={x.k} style={{ display: "flex", flexDirection: "column", border: `1px solid ${C.line}`, background: C.card, borderRadius: 20, padding: "18px 28px", minWidth: 250 }}>
              <span style={{ fontFamily: "JB", fontSize: 20, color: C.mute }}>{x.k}</span>
              <span style={{ fontSize: 64, color: x.c, letterSpacing: -2 }}>{x.v}</span>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 40, marginTop: 24, color: C.mute }}>No scored calls yet.</div>
      )}
    </Frame>,
    { ...OG, fonts },
  );
}
