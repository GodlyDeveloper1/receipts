"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowRight, Link2, Type, LoaderCircle, TrendingUp, TrendingDown } from "lucide-react";

type Example = { trader: string; asset: string; direction: string };

export default function CheckForm({ examples = [], initial }: { examples?: Example[]; initial?: Partial<Example & { url: string }> }) {
  const router = useRouter();
  const [mode, setMode] = useState<"type" | "link">(initial?.url ? "link" : "type");
  const [url, setUrl] = useState(initial?.url ?? "");
  const [trader, setTrader] = useState(initial?.trader ?? "");
  const [asset, setAsset] = useState(initial?.asset ?? "");
  const [direction, setDirection] = useState(initial?.direction === "short" ? "short" : "long");
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  function go(p: Record<string, string>) {
    setErr("");
    start(() => router.push(`/check?${new URLSearchParams(p)}`));
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "link") {
      if (!/(x|twitter)\.com\/[^/]+\/status/i.test(url)) return setErr("Paste a post link like x.com/handle/status/123…");
      go({ url });
    } else {
      if (!trader.trim() || !asset.trim()) return setErr("Add a trader and an asset.");
      go({ trader, asset, direction });
    }
  }

  return (
    <form className="checker" onSubmit={submit} id="check">
      <div className="tabs" role="tablist">
        <button type="button" role="tab" className="tab" aria-selected={mode === "type"} onClick={() => setMode("type")}>
          <Type size={15} /> Type the call
        </button>
        <button type="button" role="tab" className="tab" aria-selected={mode === "link"} onClick={() => setMode("link")}>
          <Link2 size={15} /> Paste an X post
        </button>
      </div>
      {mode === "type" ? (
        <div className="row">
          <div className="field">
            <label htmlFor="t">Trader</label>
            <input id="t" placeholder="Peter Brandt" value={trader} onChange={(e) => setTrader(e.target.value)} autoComplete="off" />
          </div>
          <div className="field" style={{ flexBasis: 150 }}>
            <label htmlFor="a">Asset</label>
            <input id="a" placeholder="Gold" value={asset} onChange={(e) => setAsset(e.target.value)} autoComplete="off" />
          </div>
          <div className="seg" role="group" aria-label="Direction">
            <button type="button" className="long" aria-pressed={direction === "long"} onClick={() => setDirection("long")}>
              <TrendingUp size={16} /> Long
            </button>
            <button type="button" className="short" aria-pressed={direction === "short"} onClick={() => setDirection("short")}>
              <TrendingDown size={16} /> Short
            </button>
          </div>
          <button className="go" disabled={pending}>
            {pending ? <LoaderCircle size={18} className="spin" /> : <ArrowRight size={18} />} Check receipts
          </button>
        </div>
      ) : (
        <div className="row">
          <div className="field" style={{ flexBasis: 420 }}>
            <label htmlFor="u">X post link</label>
            <input id="u" placeholder="https://x.com/PeterLBrandt/status/1867…" value={url} onChange={(e) => setUrl(e.target.value)} autoComplete="off" />
          </div>
          <button className="go" disabled={pending}>
            {pending ? <LoaderCircle size={18} className="spin" /> : <ArrowRight size={18} />} Check receipts
          </button>
        </div>
      )}
      <div className="examples">
        {err ? (
          <span style={{ color: "var(--red)", fontWeight: 600 }}>{err}</span>
        ) : examples.length ? (
          <>
            <span>Try a real one:</span>
            {examples.map((x) => (
              <button
                type="button"
                key={x.trader + x.asset}
                className="chip"
                onClick={() => {
                  setMode("type"); setTrader(x.trader); setAsset(x.asset); setDirection(x.direction);
                  go({ trader: x.trader, asset: x.asset, direction: x.direction });
                }}
              >
                {x.trader} · {x.asset} · {x.direction}
              </button>
            ))}
          </>
        ) : (
          <span>We match pasted posts against Centaur&apos;s logged calls. We never scrape X.</span>
        )}
      </div>
    </form>
  );
}
