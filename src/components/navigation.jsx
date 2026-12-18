"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  CalendarDays,
  FolderOpen,
  ListChecks,
  Printer,
  Settings2,
  Clock3,
  RefreshCw,
} from "lucide-react";

const links = [
  ["/", "Schedule", CalendarDays],
  ["/projects", "Projects", FolderOpen],
  ["/tasks", "Tasks", ListChecks],
  ["/printers", "Printers", Printer],
  ["/settings", "Settings", Settings2],
];

function WorkshopClock({ zone }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      timeStyle: "medium",
    });
    const update = () => setTime(format.format(new Date()));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [zone]);
  return (
    <div className="clock">
      <Clock3 size={18} />
      <div>
        <strong>{time || "—"}</strong>
        <span>{zone}</span>
      </div>
    </div>
  );
}

export function Navigation({ zone }) {
  const path = usePathname();
  return (
    <aside>
      <Link className="brand" href="/">
        <span className="logo" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        Printworks
      </Link>
      <div className="nav-label">Workspace</div>
      <nav aria-label="Workspace">
        {links.map(([href, title, Icon]) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
          >
            <Icon size={19} />
            {title}
          </Link>
        ))}
      </nav>
      <WorkshopClock zone={zone} />
    </aside>
  );
}

export function RefreshSchedule() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      className="secondary refresh"
      title="Refresh schedule"
      aria-label="Refresh schedule"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <RefreshCw size={17} />
    </button>
  );
}
