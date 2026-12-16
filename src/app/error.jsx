"use client";
export default function ErrorPage({ reset }) {
  return (
    <section className="panel">
      <h1>Workspace unavailable</h1>
      <p>
        Check that PostgreSQL is running, DATABASE_URL is configured, and the
        migrations have been applied.
      </p>
      <button onClick={reset}>Try again</button>
    </section>
  );
}
