"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="notice" style={{ marginTop: 80 }}>
      <div><h2>Couldn&apos;t load Centaur&apos;s data</h2><p>The data source didn&apos;t answer. <button className="btn" onClick={reset} style={{ marginTop: 12 }}>Try again</button></p></div>
    </div>
  );
}
