import { Inbox } from "lucide-react";

export function Heading({ title, description, children }) {
  return (
    <header className="heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

export function Panel({
  title,
  icon: Icon,
  count,
  children,
  aside,
  className = "",
}) {
  return (
    <section className={"panel " + className}>
      <header>
        <h2>
          {Icon && <Icon size={19} />}
          {title}
          {count != null && <span className="count">{count}</span>}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

export function Empty({ children, title, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <Icon size={27} />
      {title && <h3>{title}</h3>}
      <p>{children}</p>
    </div>
  );
}

export function Stamp({ value, zone }) {
  return value ? (
    <time dateTime={new Date(value).toISOString()}>
      {new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: zone,
      }).format(value)}
    </time>
  ) : (
    "—"
  );
}

export function Status({ children, tone = "" }) {
  return <span className={"status " + tone}>{children}</span>;
}
