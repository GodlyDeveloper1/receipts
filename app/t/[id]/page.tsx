import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Trophy, TriangleAlert, Activity, Layers, Radio, UserRound } from "lucide-react";
import Share from "@/components/Share";
import CountUp from "@/components/CountUp";
import Reveal from "@/components/Reveal";
import { traderProfile } from "@/lib/trader";
import { getTrader, positionReturn, windowLabel } from "@/lib/centaur";
import { ago, date, pct, price, handleOf } from "@/lib/format";

export const revalidate = 900;
type P = Promise<{ id: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { id } = await params;
  const t = await getTrader(Number(id)).catch(() => null);
  const title = t ? `${t.name}'s receipts` : "Trader";
  return {
    title,
    description: t ? `Verified track record for ${t.name}: every call, win rate and return, from Centaur data.` : undefined,
    openGraph: { title, images: [{ url: `/og/trader/${id}`, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [`/og/trader/${id}`] },
  };
}

export default async function TraderPage({ params }: { params: P }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const d = await traderProfile(Number(id));
  if (!d) notFound();
  const { trader: t, ws, assets, sources } = d;
  const an = (aid: number) => assets.get(aid)?.symbol || assets.get(aid)?.name || `#${aid}`;
  const scored = ws?.coverage.scoredPositionsCount ?? 0;
  const right = ws?.winRatePercentage != null ? Math.round((ws.winRatePercentage / 100) * scored) : null;
  const avatar = t.avatarUrl || t.source?.avatarUrl;

  const CallCard = ({ x }: { x: (typeof d.best)[number] }) => {
    const s = sources.get(x.p.id);
    const body = (
      <>
        <div className="top">
          <span><span className={`pill ${x.p.direction}`} style={{ marginRight: 8 }}>{x.p.direction}</span><b>{an(x.p.assetId)}</b> <span className="muted mono" style={{ fontSize: 12 }}>{date(x.p.openAt)}</span></span>
          <span className={`big ${x.r.pct > 0 ? "up" : "down"}`}>{pct(x.r.pct)}</span>
        </div>
        {s?.text && <q>{s.text}</q>}
        <span className="muted mono" style={{ fontSize: 11 }}>entry {price(x.p.openPrice)} · after {windowLabel(x.r.window)}{s?.url && <> · source <ExternalLink size={11} /></>}</span>
      </>
    );
    return s?.url ? <a className="callcard" href={s.url} target="_blank" rel="noreferrer">{body}</a> : <div className="callcard">{body}</div>;
  };

  return (
    <div className="wrap">
      <div className="t-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {avatar ? <img className="avatar" src={avatar} alt="" /> : <span className="avatar"><UserRound size={36} /></span>}
        <div style={{ flex: 1, minWidth: 260 }}>
          <span className="eyebrow">Verified track record</span>
          <h1>{t.name}</h1>
          <p className="muted" style={{ margin: "8px 0 0" }}>
            {t.source?.profileUrl ? <a href={t.source.profileUrl} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{handleOf(t)}</a> : handleOf(t)}
            {t.source?.audienceCount ? ` · ${t.source.audienceCount.toLocaleString()} followers` : ""}
            {d.stats?.summary.directionBias ? ` · leans ${d.stats.summary.directionBias.label}` : ""}
          </p>
        </div>
      </div>

      <div className="grid4">
        <div className="tile hl"><span>Win rate · {ws ? windowLabel(ws.window) : "—"}</span><b>{ws?.winRatePercentage != null ? <CountUp value={ws.winRatePercentage} suffix="%" /> : "—"}</b></div>
        <div className="tile"><span>Calls tracked</span><b><CountUp value={Math.max(d.total, ws?.positionsCount ?? 0)} /></b></div>
        <div className="tile"><span>Right / scored</span><b>{right ?? "—"}<span className="muted" style={{ fontSize: "0.5em" }}>/{scored}</span></b></div>
        <div className="tile"><span>Avg return</span><b className={(ws?.averageReturnPercentage ?? 0) >= 0 ? "up" : "down"}>{ws?.averageReturnPercentage != null ? <CountUp value={ws.averageReturnPercentage} decimals={1} suffix="%" signed /> : "—"}</b></div>
      </div>

      <Share
        path={`/t/${t.id}`}
        og={`/og/trader/${t.id}`}
        text={ws?.winRatePercentage != null ? `${handleOf(t)}'s receipts: ${right} of ${scored} calls right (${ws.winRatePercentage.toFixed(0)}%), avg ${pct(ws.averageReturnPercentage)}. Check before you copy.` : `${handleOf(t)}'s receipts, verified.`}
      />

      <div className="two" style={{ marginTop: 28 }}>
        <Reveal>
          <div className="panel">
            <h3><Layers size={18} /> Record by asset</h3>
            {d.perAsset.length ? d.perAsset.map((a) => (
              <Link key={a.assetId} className="asset-row" href={`/check?${new URLSearchParams({ trader: t.name, asset: an(a.assetId), direction: d.stats?.summary.directionBias.label === "short" ? "short" : "long" })}`}>
                <b>{an(a.assetId)}</b>
                <div className="bar"><i style={{ width: `${a.winRate ?? 0}%` }} /></div>
                <span className="mono" style={{ textAlign: "right" }}>{a.right != null ? `${a.right}/${a.scored}` : `${a.calls} calls`}</span>
              </Link>
            )) : <p className="empty">No asset breakdown available.</p>}
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div className="panel">
            <h3><Radio size={18} /> Holding now</h3>
            {d.open.length ? (
              <table className="table">
                <thead><tr><th>Asset</th><th>Since</th><th className="r">Entry</th><th className="r">Now</th></tr></thead>
                <tbody>
                  {d.open.slice(0, 8).map((o) => (
                    <tr key={o.id}>
                      <td><span className={`pill ${o.direction}`} style={{ marginRight: 6, fontSize: 10 }}>{o.direction}</span><b>{an(o.assetId)}</b></td>
                      <td className="muted">{ago(o.openAt)}</td>
                      <td className="r mono">{price(o.openPrice)}</td>
                      <td className={`r mono ${(o.currentReturnPercentage ?? 0) >= 0 ? "up" : "down"}`}><b>{pct(o.currentReturnPercentage)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="empty">No open positions right now.</p>}
          </div>
        </Reveal>
      </div>

      <div className="two">
        <Reveal><div className="panel"><h3><Trophy size={18} /> Best calls</h3>{d.best.length ? d.best.map((x) => <CallCard key={x.p.id} x={x} />) : <p className="empty">No scored calls yet.</p>}</div></Reveal>
        <Reveal delay={100}><div className="panel"><h3><TriangleAlert size={18} /> Worst calls</h3>{d.worst.length ? d.worst.map((x) => <CallCard key={x.p.id} x={x} />) : <p className="empty">No scored calls yet.</p>}</div></Reveal>
      </div>

      <Reveal>
        <div className="panel" style={{ marginTop: 12 }}>
          <h3><Activity size={18} /> Recent calls</h3>
          {d.recent.length ? (
            <div className="timeline">
              {d.recent.map((p) => {
                const r = positionReturn(p);
                const s = sources.get(p.id);
                return (
                  <div key={p.id} className={`tl ${r ? (r.pct > 0 ? "win" : "loss") : ""}`}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                      <span><span className={`pill ${p.direction}`} style={{ fontSize: 10, marginRight: 8 }}>{p.direction}</span><b>{an(p.assetId)}</b> <span className="muted mono" style={{ fontSize: 12 }}>at {price(p.openPrice)} · {date(p.openAt)}</span></span>
                      <span className={`mono ${r ? (r.pct > 0 ? "up" : "down") : "muted"}`}>{r ? `${pct(r.pct)} · ${r.window}` : "pending"}</span>
                    </div>
                    {s?.url && <a href={s.url} target="_blank" rel="noreferrer" className="muted" style={{ fontSize: 14, display: "inline-flex", gap: 4, alignItems: "center", marginTop: 4 }}>{(s.text ?? "Source post").slice(0, 110)}{(s.text?.length ?? 0) > 110 ? "…" : ""} <ExternalLink size={12} /></a>}
                  </div>
                );
              })}
            </div>
          ) : <p className="empty">No calls on record.</p>}
        </div>
      </Reveal>
      <p className="muted mono" style={{ fontSize: 12, marginTop: 16 }}>Win rate and averages are Centaur&apos;s own metrics: share of calls with a positive return {ws ? windowLabel(ws.window) : "30 days"} after the call. Per-call outcomes use the longest ready window (30D, then 7D, then 1D).</p>
    </div>
  );
}
