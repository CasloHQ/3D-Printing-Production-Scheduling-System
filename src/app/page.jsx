import Link from "next/link";
import {
  getJobs,
  getPrinters,
  getSettings,
  getTasks,
} from "../server/queries.mjs";
import { Heading, Panel, Stamp, Status, Empty } from "../components/display";
import { Form } from "../components/forms";
import { Timeline } from "../components/timeline";

function JobRow({ job: j }) {
  const delta = j.actual_start
    ? Math.round((j.actual_start - j.planned_start) / 60000)
    : 0;
  return (
    <tr id={"job-" + j.id}>
      <td>
        <strong>{j.name}</strong>
        <small>
          {j.model} · Task #{j.task_id}
        </small>
      </td>
      <td>{j.printer ?? "Unassigned"}</td>
      <td>
        <Stamp value={j.start} />
        <small>
          End · <Stamp value={j.finish} />
        </small>
      </td>
      <td>{j.minutes} min</td>
      <td>
        <Status tone={j.actual_start && !j.actual_end ? "active" : ""}>
          {j.actual_end
            ? "Complete"
            : j.actual_start
              ? "Printing"
              : j.printer
                ? "Scheduled"
                : "Waiting"}
        </Status>
        {j.actual_start && (
          <small>
            {delta === 0
              ? "Started on time"
              : Math.abs(delta) + " min " + (delta < 0 ? "early" : "late")}
          </small>
        )}
      </td>
      <td>
        {!j.actual_end && j.printer && (
          <Form
            compact
            kind="event"
            label={j.actual_start ? "Complete" : "Mark started"}
          >
            <input type="hidden" name="id" value={j.id} />
            <input type="hidden" name="printer" value={j.printer_id} />
            <input
              type="hidden"
              name="event"
              value={j.actual_start ? "finish" : "start"}
            />
          </Form>
        )}
      </td>
    </tr>
  );
}
export default async function Schedule({ searchParams }) {
  const [jobs, printers, settings, tasks, params] = await Promise.all([
    getJobs(),
    getPrinters(),
    getSettings(),
    getTasks(),
    searchParams,
  ]);
  const requested =
    typeof params.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.day)
      ? new Date(params.day + "T00:00:00")
      : null;
  const day = requested && Number.isFinite(+requested) ? requested : new Date();
  day.setHours(0, 0, 0, 0);
  const metrics = [
    [
      "Available printers",
      printers.filter((p) => p.enabled && !p.running && !p.changing).length,
      "of " + printers.length + " registered",
    ],
    [
      "Printing now",
      printers.filter((p) => p.running).length,
      "jobs in progress",
    ],
    [
      "Queued jobs",
      jobs.filter((j) => !j.actual_start).length,
      "awaiting a start",
    ],
    [
      "Deadline risks",
      tasks.filter(
        (t) => t.total !== t.complete && (!t.eta || t.eta > t.deadline),
      ).length,
      "tasks needing attention",
    ],
  ];
  return (
    <>
      <Heading
        title="Production schedule"
        description="Printer assignments, operating windows and the job queue."
      >
        <Link className="button" href="/tasks">
          ＋ New task
        </Link>
      </Heading>
      <div className="metrics">
        {metrics.map(([label, value, note]) => (
          <section key={label}>
            <div>{label}</div>
            <strong>{value}</strong>
            <small>{note}</small>
          </section>
        ))}
      </div>
      <Timeline day={day} jobs={jobs} printers={printers} settings={settings} />
      <Panel
        title="Production jobs"
        aside={
          <small>{Intl.DateTimeFormat().resolvedOptions().timeZone}</small>
        }
      >
        {!jobs.length ? (
          <Empty>
            Register a project and create a task to populate the queue.
          </Empty>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "G-code file",
                    "Printer",
                    "Start / finish",
                    "Duration",
                    "Status",
                    "Action",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <JobRow key={j.id} job={j} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
