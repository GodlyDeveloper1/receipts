import type { Metadata } from "next";
import { headers } from "next/headers";
import { Bot, FileText } from "lucide-react";
import { agentsMd } from "@/lib/agentdoc";

export const metadata: Metadata = { title: "For agents", description: "Let your trading agent verify a call before copying it." };

export default async function Agents() {
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  return (
    <div className="wrap" style={{ paddingTop: 56, maxWidth: 900 }}>
      <span className="eyebrow"><Bot size={14} /> For trading agents</span>
      <h1 className="h2" style={{ fontSize: "clamp(40px,7vw,80px)", marginTop: 12 }}>Verify before you copy.</h1>
      <p className="lead">One GET, same verdict as the site, as JSON. Also at <a href="/agents.md" style={{ textDecoration: "underline" }}>/agents.md</a> and <a href="/llms.txt" style={{ textDecoration: "underline" }}>/llms.txt</a>.</p>
      <div style={{ display: "flex", gap: 10, margin: "18px 0 28px", flexWrap: "wrap" }}>
        <a className="btn primary" href="/agents.md"><FileText size={16} /> agents.md</a>
        <a className="btn" href="/llms.txt"><FileText size={16} /> llms.txt</a>
      </div>
      <pre className="code" style={{ whiteSpace: "pre-wrap" }}>{agentsMd(origin)}</pre>
    </div>
  );
}
