import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section" style={{ display: "grid", gap: 16, justifyItems: "start" }}>
      <p className="label">404 · Not found</p>
      <h1 className="h2">This page isn’t on file.</h1>
      <p className="lede">The address may be mistyped, or the page may have moved.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link className="button button--primary" href="/">
          Go to the start
        </Link>
        <Link className="button" href="/work">
          See all work
        </Link>
      </div>
    </div>
  );
}
