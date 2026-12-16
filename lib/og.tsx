import "server-only";

export const OG = { width: 1200, height: 630 };
export const C = { ink: "#050505", card: "#0e0e0e", line: "#262626", paper: "#f5f5f5", mute: "#8a8a8a", acc: "#c6ff1a", red: "#ff4d4d" };

async function font(url: string) {
  try {
    const r = await fetch(url, { next: { revalidate: 86400 } });
    if (!r.ok) return null;
    return await r.arrayBuffer();
  } catch {
    return null;
  }
}

export async function ogFonts() {
  const [bold, mono] = await Promise.all([
    font("https://cdn.jsdelivr.net/fontsource/fonts/space-grotesk@latest/latin-700-normal.woff"),
    font("https://cdn.jsdelivr.net/fontsource/fonts/jetbrains-mono@latest/latin-500-normal.woff"),
  ]);
  const fonts: { name: string; data: ArrayBuffer; weight: 700 | 500; style: "normal" }[] = [];
  if (bold) fonts.push({ name: "SG", data: bold, weight: 700, style: "normal" });
  if (mono) fonts.push({ name: "JB", data: mono, weight: 500, style: "normal" });
  return fonts;
}

export function Frame({ children, footer }: { children: React.ReactNode; footer: string }) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.ink, color: C.paper, padding: 56, fontFamily: "SG" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: C.acc, display: "flex" }} />
          Receipts
        </div>
        <div style={{ fontFamily: "JB", fontSize: 20, color: C.mute }}>did they actually call it?</div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "JB", fontSize: 20, color: C.mute, borderTop: `1px solid ${C.line}`, paddingTop: 22 }}>
        <span>{footer}</span>
        <span>Data by Centaur</span>
      </div>
    </div>
  );
}
