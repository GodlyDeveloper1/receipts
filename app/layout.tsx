import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ReceiptText, Database } from "lucide-react";
import "./globals.css";

const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Receipts — did they actually call it?", template: "%s · Receipts" },
  description:
    "Someone on X just told you to long gold. Before you copy them, check their receipts: every past call, win rate and return, verified by Centaur.",
  openGraph: { siteName: "Receipts", type: "website", images: [{ url: "/og/check", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og/check"] },
};
export const viewport: Viewport = { themeColor: "#0b0b0b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700;800&display=swap"
        />
      </head>
      <body>
        <header className="nav">
          <div className="wrap">
            <Link href="/" className="logo" aria-label="Receipts home">
              <span className="logo-mark"><ReceiptText size={18} strokeWidth={2.4} /></span>
              Receipts
            </Link>
            <nav className="nav-links">
              <Link href="/leaderboard">Leaderboard</Link>
              <Link href="/agents" className="hide-sm">For agents</Link>
              <Link href="/#check" className="cta">Check a call</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="foot">
          <div className="wrap">
            <span>Receipts shows what traders called and what happened next. Not financial advice.</span>
            <a className="credit" href="https://centaur.io" target="_blank" rel="noreferrer">
              <Database size={15} /> Data by Centaur
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
