"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/", "Schedule", "▤"],
  ["/projects", "Projects", "▱"],
  ["/tasks", "Tasks", "☷"],
  ["/printers", "Printers", "▣"],
  ["/settings", "Configuration", "⚙"],
];
export function Navigation() {
  const path = usePathname();
  return (
    <aside>
      <Link className="brand" href="/">
        <span className="logo">
          <i />
          <i />
          <i />
        </span>
        Printworks
      </Link>
      <nav aria-label="Workspace">
        {links.map(([href, title, icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
          >
            <b aria-hidden="true">{icon}</b>
            {title}
          </Link>
        ))}
      </nav>
      <div className="local">
        <i /> Local workspace
      </div>
    </aside>
  );
}
