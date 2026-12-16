export default function Loading() {
  return (
    <div className="wrap" style={{ paddingTop: 56 }}>
      <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
        <div className="skel" style={{ width: 92, height: 92, borderRadius: "50%" }} />
        <div className="skel" style={{ height: 64, width: 360 }} />
      </div>
      <div className="grid4" style={{ marginTop: 32 }}>{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 120 }} />)}</div>
      <div className="two" style={{ marginTop: 28 }}><div className="skel" style={{ height: 280 }} /><div className="skel" style={{ height: 280 }} /></div>
    </div>
  );
}
