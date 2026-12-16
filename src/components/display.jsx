export function Heading({ title, description, children }) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </header>
  );
}
export function Panel({ title, children, aside }) {
  return (
    <section className="panel">
      <header>
        <h2>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  );
}
export function Empty({ children }) {
  return <p className="empty">{children}</p>;
}
export function Stamp({ value }) {
  return value ? (
    <time dateTime={new Date(value).toISOString()}>
      {new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(value)}
    </time>
  ) : (
    "—"
  );
}
export function Status({ children, tone = "" }) {
  return <span className={"status " + tone}>{children}</span>;
}
