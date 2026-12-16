import Link from "next/link";
import { ArrowUpRight, Search, ScrollText, ShieldCheck, Bot } from "lucide-react";
import CheckForm from "@/components/CheckForm";
import Reveal from "@/components/Reveal";
import { exampleCalls } from "@/lib/trader";
import { pct } from "@/lib/format";

export const revalidate = 900;

function Cube({ top }: { top?: Awaited<ReturnType<typeof exampleCalls>>["rows"][number] }) {
  const tp = top?.timeBasedPerformance;
  const avg = tp?.averageReturnPercentage ?? null;
  return (
    <div className="scene" aria-hidden>
      <div className="scene-inner">
        <div className="orbit" />
        <div className="cube">
          <div className="face f1"><span>WIN RATE</span><b className="acc">{tp?.winRatePercentage != null ? `${tp.winRatePercentage.toFixed(0)}%` : "—"}</b><span>{top?.trader?.name ?? "verified"}</span></div>
          <div className="face f2"><span>CALLS</span><b>{tp?.positionsCount ?? "—"}</b><span>on record</span></div>
          <div className="face f3"><span>AVG RETURN</span><b className={avg != null && avg < 0 ? "neg" : "acc"}>{pct(avg, 1)}</b><span>per call</span></div>
          <div className="face f4"><span>SOURCE</span><b>POST</b><span>linked</span></div>
          <div className="face f5" /><div className="face f6" />
        </div>
      </div>
    </div>
  );
}

export default async function Home() {
  const data = await exampleCalls().catch(() => ({ rows: [], examples: [] }));
  const ticker = data.rows.slice(0, 8);

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <span className="eyebrow"><span className="dot" /> Live track records · {data.rows.length ? "verified by Centaur" : "powered by Centaur"}</span>
          <h1 className="h1">
            <span className="line"><span>Someone on X just</span></span>
            <span className="line"><span>told you to <span className="mark">long gold.</span></span></span>
          </h1>
          <div className="hero-grid">
            <div>
              <p className="sub">Before you copy them, check their receipts. Every time they made that call, whether it worked, and whether they still hold it.</p>
            </div>
            <Cube top={data.rows[0]} />
          </div>
          <CheckForm examples={data.examples} />
        </div>

        {ticker.length > 0 && (
          <div className="ticker" aria-label="Top traders by win rate">
            <div className="ticker-track">
              {[...ticker, ...ticker].map((r, i) => (
                <Link key={i} href={`/t/${r.traderId}`} className="tick">
                  <b>{r.trader?.name ?? `Trader ${r.traderId}`}</b>
                  <span className="up">{r.metricValue?.toFixed(0)}% right</span>
                  <span className="muted">{r.timeBasedPerformance.positionsCount} calls</span>
                  <span className={(r.timeBasedPerformance.averageReturnPercentage ?? 0) >= 0 ? "up" : "down"}>
                    avg {pct(r.timeBasedPerformance.averageReturnPercentage)}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="section">
        <div className="wrap">
          <Reveal><h2 className="h2">Talk is cheap.<br /><span className="muted">The record isn&apos;t.</span></h2></Reveal>
          <div className="steps">
            {[
              { i: Search, n: "01", h: "Paste the post or type the call", p: "An X link, or just “Brandt, Gold, long”. We match it to the trader and asset in Centaur’s data." },
              { i: ScrollText, n: "02", h: "Get the receipt in one sentence", p: "How often they made this exact call, how many were right, the average return, the last result." },
              { i: ShieldCheck, n: "03", h: "Check the evidence", p: "Every past call with date, entry and outcome, linked to the original post. No data, no verdict." },
            ].map((s, k) => (
              <Reveal key={s.n} delay={k * 90}>
                <div className="step">
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="n">{s.n}</span>
                    <s.i size={22} />
                  </div>
                  <div><h3>{s.h}</h3><p>{s.p}</p></div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap two" style={{ alignItems: "center", gap: 40 }}>
          <Reveal>
            <span className="eyebrow"><Bot size={14} /> For trading agents</span>
            <h2 className="h2" style={{ marginTop: 14 }}>Agents copy calls too. Make them check first.</h2>
            <p className="lead">One GET returns the same verdict as JSON, with every matching call and its source post.</p>
            <Link href="/agents" className="btn" style={{ marginTop: 10 }}>Read the agent docs <ArrowUpRight size={16} /></Link>
          </Reveal>
          <Reveal delay={120}>
            <pre className="code">
{`$ curl "`}<span className="k">/api/check</span>{`?trader=Peter+Brandt&asset=Gold&direction=long"

{
  "status": "ok",
  "sentence": "Peter Brandt has called Gold long …",
  "record": { "calls": …, "right": …, "winRate": … },
  "holding": null,
  "calls": [ … ]
}`}
            </pre>
          </Reveal>
        </div>
      </section>
    </>
  );
}
