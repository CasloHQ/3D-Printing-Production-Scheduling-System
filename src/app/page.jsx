import Link from "next/link";
import {
  Activity,
  CalendarDays,
  Layers,
  Plus,
  Printer,
  TriangleAlert,
} from "lucide-react";
import {
  getJobs,
  getPrinters,
  getSettings,
  getTasks,
} from "../server/queries.mjs";
import { Heading } from "../components/display";
import { RefreshSchedule } from "../components/navigation";
import { Timeline } from "../components/timeline";
import { JobQueue } from "../components/job-queue";

export default async function Schedule({ searchParams }) {
  const [jobs, printers, settings, tasks, params] = await Promise.all([
    getJobs(),
    getPrinters(),
    getSettings(),
    getTasks(),
    searchParams,
  ]);
  const today = new Date();
  const requested =
    typeof params.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.day)
      ? new Date(params.day + "T00:00:00")
      : null;
  const day =
    requested && Number.isFinite(+requested) ? requested : new Date(today);
  day.setHours(0, 0, 0, 0);
  const metrics = [
    {
      label: "Available printers",
      icon: Printer,
      color: "blue",
      value: printers.filter((p) => p.enabled && !p.running && !p.changing)
        .length,
      total: printers.length,
    },
    {
      label: "Printing now",
      icon: Activity,
      color: "green",
      value: printers.filter((p) => p.running).length,
    },
    {
      label: "Queued jobs",
      icon: Layers,
      color: "purple",
      value: jobs.filter((j) => !j.actual_start).length,
    },
    {
      label: "Deadline risks",
      icon: TriangleAlert,
      color: "orange",
      value: tasks.filter(
        (t) => t.total !== t.complete && (!t.eta || t.eta > t.deadline),
      ).length,
    },
  ];
  return (
    <>
      <Heading
        title="Production schedule"
        description={
          <>
            <CalendarDays size={15} />
            {today.toLocaleDateString("en-GB", { dateStyle: "full" })}
          </>
        }
      >
        <RefreshSchedule />
        <Link className="button" href="/tasks">
          <Plus size={18} />
          New task
        </Link>
      </Heading>
      <div className="metrics">
        {metrics.map(({ label, icon: Icon, color, value, total }) => (
          <section key={label}>
            <div>
              <h2>{label}</h2>
              <strong>
                {value}
                {total != null && <span> / {total}</span>}
              </strong>
            </div>
            <span className={"tile " + color}>
              <Icon size={21} />
            </span>
          </section>
        ))}
      </div>
      <Timeline day={day} jobs={jobs} printers={printers} settings={settings} />
      <JobQueue
        jobs={jobs}
        zone={Intl.DateTimeFormat().resolvedOptions().timeZone}
      />
    </>
  );
}
