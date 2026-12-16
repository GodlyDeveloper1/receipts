import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, SearchX, ExternalLink, TrendingUp, TrendingDown, UserRound } from "lucide-react";
import CheckForm from "@/components/CheckForm";
import Share from "@/components/Share";
import CountUp from "@/components/CountUp";
import { checkCall, type CheckResult } from "@/lib/check";
import { date, pct, price, handleOf } from "@/lib/format";

type SP = Promise<Record<string, string | undefined>>;

function qs(sp: Record<string, string | undefined>) {
  const p = new URLSearchParams();
  for (const k of ["url", "trader", "asset", "direction"]) if (sp[k]) p.set(k, sp[k]!);
  return p.toString();
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const q = qs(sp);
  const title = sp.trader && sp.asset ? `Did ${sp.trader} call ${sp.asset} ${sp.direction ?? ""} right?` : "Check a call";
  return {
    title,
    openGraph: { title, images: [{ url: `/og/check?${q}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, images: [`/og/check?${q}`] },
  };
}

function Barcode({ seed }: { seed: number }) {
  const bars = Array.from({ length: 42 }, (_, i) => 1 + ((seed * (i + 7) * 2654435761) % 4));
  return <div className="barcode" aria-hidden>{bars.map((w, i) => <i key={i} style={{ width: w }} />)}</div>;
}

function Zig({ pos }: { pos: "top" | "bot" }) {
  return (
    <svg className={`zig ${pos}`} viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden>
      <path fill="currentColor" d={`M0 12 ${Array.from({ length: 50 }, (_, i) => `L${i * 2 + 1} 2 L${i * 2 + 2} 12`).join(" ")} Z`} />
    </svg>
  );
}

function Receipt({ r }: { r: Extract<CheckResult, { status: "ok" | "no_calls" }> }) {
  const t = r.trader;
  const rate = r.record.winRate;
  const verdict = rate === null ? null : rate >= 60 ? { c: "var(--blue)", t: "MOSTLY RIGHT" } : rate >= 45 ? { c: "var(--paper)", t: "COIN FLIP" } : { c: "var(--red)", t: "MOSTLY WRONG" };
  return (
    <article className="receipt">
      <Zig pos="top" />
      <div className="r-head">
        <span>Receipt · {r.trader.source?.platform ?? "Centaur"} trader</span>
        <span>{date(new Date().toISOString())}</span>
      </div>

      <div className="who">
        {t.avatarUrl || t.source?.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="avatar" src={(t.avatarUrl || t.source?.avatarUrl)!} alt="" />
        ) : (
          <span className="avatar"><UserRound size={22} /></span>
        )}
        <div>
          <h2>{t.name}</h2>
          <Link href={`/t/${t.id}`}>{handleOf(t)} · full track record →</Link>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
        <span className="pill asset">{r.asset.symbol || r.asset.name}</span>
        <span className={`pill ${r.direction}`}>{r.direction === "long" ? <TrendingUp size={14} /> : <TrendingDown size={14} />}{r.direction}</span>
      </div>

      {verdict && (
        <div className="stamp" style={{ color: verdict.c }}>
          {r.record.right}/{r.record.scored}
          <small>{verdict.t}</small>
        </div>
      )}

      <p className="answer">{r.sentence}</p>

      {r.fromPost && (
        <p style={{ marginTop: 14, color: "#5a564f", fontSize: 14 }}>
          Matched from the post you pasted{r.fromPost.url && <> · <a href={r.fromPost.url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>open post</a></>}
        </p>
      )}

      {r.status === "ok" && (
        <>
          <div className="kpis">
            <div className="kpi"><span>Times called</span><b><CountUp value={r.record.calls} /></b></div>
            <div className="kpi"><span>Right</span><b>{r.record.right ?? "—"}<span style={{ fontSize: 18, color: "#8c877d", display: "inline" }}>/{r.record.scored}</span></b></div>
            <div className="kpi"><span>Avg return {r.record.window && `· ${r.record.window}`}</span><b className={(r.record.avgReturn ?? 0) >= 0 ? "up" : "down"}>{r.record.avgReturn === null ? "—" : <CountUp value={r.record.avgReturn} decimals={1} suffix="%" signed />}</b></div>
            <div className="kpi"><span>Holding now</span><b className={r.holding ? ((r.holding.currentReturn ?? 0) >= 0 ? "up" : "down") : ""}>{r.holding ? pct(r.holding.currentReturn) : "No"}</b></div>
          </div>

          <table className="calls">
            <thead>
              <tr><th>Date</th><th className="r">Entry</th><th className="r">Outcome</th><th className="hide-sm">Source</th></tr>
            </thead>
            <tbody>
              {r.calls.slice(0, 25).map((c, i) => (
                <tr key={c.positionId} style={{ animationDelay: `${1.0 + i * 0.05}s` }}>
                  <td>{date(c.openAt)}</td>
                  <td className="r">{price(c.entry)}</td>
                  <td className="r">
                    {c.outcome ? (
                      <b className={c.outcome.right ? "up" : "down"}>{pct(c.outcome.pct)} <span style={{ color: "#8c877d", fontWeight: 400 }}>{c.outcome.window}</span></b>
                    ) : <span style={{ color: "#8c877d" }}>pending</span>}
                  </td>
                  <td className="src hide-sm">
                    {c.source?.url ? (
                      <a href={c.source.url} target="_blank" rel="noreferrer">
                        {(c.source.text ?? "Source post").slice(0, 60)}{(c.source.text?.length ?? 0) > 60 ? "…" : ""} <ExternalLink size={12} />
                      </a>
                    ) : <span style={{ color: "#8c877d" }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {r.calls.length === 0 && <p className="empty">The individual calls are older than the history window Centaur returns for this key. The totals above are Centaur&apos;s all-history stats.</p>}
          {r.calls.length > 0 && r.calls.length < r.record.calls && r.record.listedFrom && <p style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--mute)" }}>Showing the {r.calls.length} calls since {date(r.record.listedFrom)}; totals cover all {r.record.calls} in Centaur&apos;s history.</p>}
          {r.calls.length > 25 && <p style={{ fontFamily: "var(--mono)", fontSize: 12, color: "#8c877d" }}>+ {r.calls.length - 25} older calls on the trader page</p>}
        </>
      )}

      <div className="r-foot">
        <span>&quot;Right&quot; = positive return {r.record.window ? `${r.record.window.replace("D", " days")}` : "at the measurement window"} after the call · Data by Centaur</span>
        <Barcode seed={t.id + r.asset.id} />
      </div>
      <Zig pos="bot" />
    </article>
  );
}

export default async function CheckPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = qs(sp);
  let result: CheckResult | null = null;
  let failure: string | null = null;
  if (q) {
    try {
      result = await checkCall(sp);
    } catch (e) {
      const err = e as { status?: number; message?: string };
      failure = err.status === 429 ? "Centaur's rate limit was hit. Try again in a minute." : "We couldn't reach Centaur's data just now. Try again in a moment.";
      console.error(e);
    }
  }

  return (
    <div className="wrap">
      <div style={{ paddingTop: 40 }}>
        <CheckForm key={q} initial={{ url: sp.url, trader: result && "trader" in result && result.trader ? result.trader.name : sp.trader, asset: sp.asset, direction: sp.direction }} />
      </div>

      {!q && <div className="notice"><SearchX /><div><h2>Nothing to check yet</h2><p>Paste an X post or type a trader, an asset and a direction.</p></div></div>}
      {failure && <div className="notice"><SearchX /><div><h2>Data unavailable</h2><p>{failure}</p></div></div>}

      {result && (result.status === "ok" || result.status === "no_calls") ? (
        <div className="receipt-wrap">
          <Receipt r={result} />
          <Share
            path={`/check?${new URLSearchParams({ trader: result.trader.name, asset: result.asset.symbol || result.asset.name, direction: result.direction })}`}
            og={`/og/check?${new URLSearchParams({ trader: result.trader.name, asset: result.asset.symbol || result.asset.name, direction: result.direction })}`}
            text={
              result.status === "ok" && result.record.right !== null
                ? `${handleOf(result.trader)} called ${result.asset.name} ${result.direction} ${result.record.calls} times. Right ${result.record.right} of ${result.record.scored}. Checked the receipts before copying.`
                : `Checked ${handleOf(result.trader)}'s receipts on ${result.asset.name} ${result.direction}.`
            }
          />
          <p style={{ textAlign: "center", marginTop: 18 }}>
            <Link href={`/t/${result.trader.id}`} className="btn">See {result.trader.name}&apos;s full record <ArrowUpRight size={16} /></Link>
          </p>
        </div>
      ) : result ? (
        <div className="notice">
          <SearchX />
          <div>
            <h2>Can&apos;t answer that from Centaur&apos;s data</h2>
            <p>{"message" in result ? result.message : ""}</p>
            {"trader" in result && result.trader && (
              <p style={{ marginTop: 10 }}><Link href={`/t/${result.trader.id}`} style={{ textDecoration: "underline" }}>See {result.trader.name}&apos;s other calls</Link></p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
