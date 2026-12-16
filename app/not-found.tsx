import Link from "next/link";
export default function NotFound() {
  return (
    <div className="notice" style={{ marginTop: 80 }}>
      <div><h2>No receipts here</h2><p>That trader or page isn&apos;t in Centaur&apos;s data. <Link href="/" style={{ textDecoration: "underline" }}>Check a call</Link>.</p></div>
    </div>
  );
}
