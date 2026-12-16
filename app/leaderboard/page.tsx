import type { Metadata } from "next";
import Link from "next/link";
import { UserRound } from "lucide-react";
import { leaderboard, PERIODS, type Period } from "@/lib/trader";
import { pct, handleOf } from "@/lib/format";

export const metadata: Metadata = { title: "Leaderboard", description: "Traders ranked by how often their calls were right, and by return. Centaur data." };
export const revalidate = 900;

type SP = Promise<Record<string, string | undefined>>;

export default async function Leaderboard({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const period = (["7d", "30d", "all"].includes(sp.period ?? "") ? sp.period : "30d") as Period;
  const metric = sp.metric === "avg_return" ? "avg_return" : "win_rate";
  const min = [3, 5, 10, 25].includes(Number(sp.min)) ? Number(sp.min) : 5;
  const href = (p: Partial<{ period: string; metric: string; min: number }>) =>
    `/leaderboard?${new URLSearchParams({ period, metric, min: String(min), ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) })}`;

  let rows: Awaited<ReturnType<typeof leaderboard>> = [];
  let failed = false;
  try { rows = await leaderboard({ metric, period, min, limit: 50 }); } catch (e) { failed = true; console.error(e); }

  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <span className="eyebrow">Ranked by receipts, not followers</span>
      <h1 className="h2" style={{ fontSize: "clamp(40px,7vw,88px)", marginTop: 12 }}>Leaderboard</h1>
      <p className="lead">{period === "all" ? "Every call on record" : `Calls opened in the last ${PERIODS[period].label}`}, each measured {PERIODS[period].window === "1D" ? "1 day" : PERIODS[period].window === "7D" ? "7 days" : "30 days"} after it was made.</p>

      <div className="filters">
        <div className="seg-dark">{(["7d", "30d", "all"] as Period[]).map((p) => <Link key={p} href={href({ period: p })} aria-current={p === period}>{PERIODS[p].label}</Link>)}</div>
        <div className="seg-dark">
          <Link href={href({ metric: "win_rate" })} aria-current={metric === "win_rate"}>Win rate</Link>
          <Link href={href({ metric: "avg_return" })} aria-current={metric === "avg_return"}>Return</Link>
        </div>
        <div className="seg-dark">{[3, 5, 10, 25].map((m) => <Link key={m} href={href({ min: m })} aria-current={m === min}>{m}+ calls</Link>)}</div>
      </div>

      {failed ? <p className="empty">Centaur&apos;s data is unavailable right now. Try again shortly.</p> : rows.length === 0 ? (
        <p className="empty">No trader has {min}+ scored calls in this period yet. Lower the minimum or widen the period.</p>
      ) : (
        <div className="panel" style={{ padding: "8px 16px", overflowX: "auto" }}>
          <table className="table">
            <thead><tr><th>#</th><th>Trader</th><th className="r">Win rate</th><th className="r">Avg return</th><th className="r">Calls</th><th className="r">Bias</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.traderId}>
                  <td className={`rank ${r.rank <= 3 ? "top" : ""}`}>{String(r.rank).padStart(2, "0")}</td>
                  <td>
                    <Link href={`/t/${r.traderId}`} className="tcell">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {r.trader?.avatarUrl || r.trader?.source?.avatarUrl ? <img className="mini-av" src={(r.trader.avatarUrl || r.trader.source?.avatarUrl)!} alt="" /> : <span className="mini-av" style={{ display: "grid", placeItems: "center" }}><UserRound size={16} /></span>}
                      <span><b>{r.trader?.name ?? `Trader ${r.traderId}`}</b>{r.trader && <small>{handleOf(r.trader)}</small>}</span>
                    </Link>
                  </td>
                  <td className="r mono"><b>{r.timeBasedPerformance.winRatePercentage != null ? `${r.timeBasedPerformance.winRatePercentage.toFixed(0)}%` : "—"}</b></td>
                  <td className={`r mono ${(r.timeBasedPerformance.averageReturnPercentage ?? 0) >= 0 ? "up" : "down"}`}>{pct(r.timeBasedPerformance.averageReturnPercentage)}</td>
                  <td className="r mono">{r.timeBasedPerformance.positionsCount}</td>
                  <td className="r"><span className={`pill ${r.directionBias.label === "short" ? "short" : r.directionBias.label === "long" ? "long" : "asset"}`} style={{ fontSize: 10 }}>{r.directionBias.label}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
