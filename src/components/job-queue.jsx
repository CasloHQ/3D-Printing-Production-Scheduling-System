"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FileCode2, ListFilter, ListOrdered, Search } from "lucide-react";
import { Panel, Stamp, Status, Empty } from "./display";
import { Form, Remove } from "./forms";

function jobStatus(job) {
  if (job.actual_end) return "Complete";
  if (job.actual_start) return "Printing";
  return job.printer ? "Scheduled" : "Waiting";
}

const tones = {
  Printing: "active",
  Complete: "done",
  Scheduled: "planned",
  Waiting: "warn",
};

function JobRow({ job, zone }) {
  const delta = Math.round((job.actual_start - job.planned_start) / 60000);
  const status = jobStatus(job);
  return (
    <tr id={"job-" + job.id}>
      <td>
        <div className="file">
          <FileCode2 size={18} />
          <div>
            <strong>{job.name}</strong>
            <small>
              {job.model} · Task #{job.task_id}
            </small>
          </div>
        </div>
      </td>
      <td data-label="Printer">{job.printer ?? "Unassigned"}</td>
      <td data-label="Start / finish">
        <div>
          <Stamp value={job.start} zone={zone} />
          <small>
            End · <Stamp value={job.finish} zone={zone} />
          </small>
        </div>
      </td>
      <td data-label="Duration">{job.minutes} min</td>
      <td data-label="Status">
        <div>
          <Status tone={tones[status]}>{status}</Status>
          {job.actual_start && (
            <small>
              {delta === 0
                ? "Started on time"
                : Math.abs(delta) + " min " + (delta < 0 ? "early" : "late")}
            </small>
          )}
        </div>
      </td>
      <td>
        <div className="job-actions">
          {!job.actual_end && job.printer && (
            <Form
              compact
              kind="event"
              label={job.actual_start ? "Complete" : "Mark started"}
            >
              <input type="hidden" name="id" value={job.id} />
              <input type="hidden" name="printer" value={job.printer_id} />
              <input
                type="hidden"
                name="event"
                value={job.actual_start ? "finish" : "start"}
              />
            </Form>
          )}
          {status !== "Printing" && (
            <Remove
              item="Job"
              id={job.id}
              name={job.name + " · Job #" + job.id + " · Task #" + job.task_id}
            >
              {job.actual_end
                ? "Remove this completed entry from the schedule."
                : "Cancel this print and replan the remaining queue."}{" "}
              Removing the last job also removes its task from the register.
            </Remove>
          )}
        </div>
      </td>
    </tr>
  );
}

export function JobQueue({ jobs, zone }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const search = query.trim().toLowerCase();
  const visible = jobs.filter(
    (job) =>
      (!status || jobStatus(job) === status) &&
      [job.name, job.model, job.printer, "Task #" + job.task_id].some((text) =>
        text?.toLowerCase().includes(search),
      ),
  );

  // Timeline links must also reveal jobs hidden by a queue filter.
  useEffect(() => {
    function revealJob(event) {
      const link = event.target.closest("a[href^='#job-']");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      setQuery("");
      setStatus("");
      requestAnimationFrame(() =>
        document
          .getElementById(link.hash.slice(1))
          ?.scrollIntoView({ block: "center" }),
      );
    }
    document.addEventListener("click", revealJob);
    return () => document.removeEventListener("click", revealJob);
  }, []);

  const filters = jobs.length > 0 && (
    <div className="filters">
      <label>
        <Search size={16} />
        <input
          type="search"
          aria-label="Search jobs"
          placeholder="Search jobs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <label>
        <ListFilter size={16} />
        <select
          aria-label="Job status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {Object.keys(tones).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
    </div>
  );
  return (
    <Panel
      title="Production jobs"
      icon={ListOrdered}
      count={visible.length}
      aside={filters}
    >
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
                <th key={h} scope="col">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((job) => (
              <JobRow key={job.id} job={job} zone={zone} />
            ))}
          </tbody>
        </table>
      </div>
      {!jobs.length ? (
        <Empty title="No jobs yet">
          <Link href="/projects">Register a project</Link> and{" "}
          <Link href="/tasks">create a task</Link> to fill your queue.
        </Empty>
      ) : (
        !visible.length && (
          <Empty title="No matching jobs">
            Try another file, project, printer or status.
          </Empty>
        )
      )}
    </Panel>
  );
}
