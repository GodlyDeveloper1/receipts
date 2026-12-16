export default function Loading() {
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <div className="skel" style={{ height: 150, maxWidth: 920, borderRadius: 26 }} />
      <div className="receipt" style={{ marginTop: 48, animation: "none" }}>
        <p className="mono muted" style={{ fontSize: 12, letterSpacing: ".12em" }}>PULLING RECEIPTS FROM CENTAUR…</p>
        <div className="skel" style={{ height: 52, width: "40%", marginTop: 20 }} />
        <div className="skel" style={{ height: 90, marginTop: 24 }} />
        <div className="skel" style={{ height: 220, marginTop: 24 }} />
      </div>
    </div>
  );
}
