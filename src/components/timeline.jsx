import Image from "next/image";
import Link from "next/link";
import {
  CalendarDays,
  ChartGantt,
  ChevronLeft,
  ChevronRight,
  Moon,
  Plus,
  Printer,
} from "lucide-react";
import { SleepWindow } from "../domain/schedule.mjs";
import { Panel } from "./display";
import { TimeMarker } from "./time-marker";
import printer from "./printer.png";

function shifted(day, amount) {
  const date = new Date(day);
  date.setDate(date.getDate() + amount);
  return date;
}

function dayKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

const time = (date) =>
  date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function DateNav({ day }) {
  return (
    <div className="date-nav">
      <Link className="today" href="/">
        Today
      </Link>
      <div>
        <Link
          aria-label="Previous day"
          href={"/?day=" + dayKey(shifted(day, -1))}
        >
          <ChevronLeft size={16} />
        </Link>
        <span>
          <CalendarDays size={15} />
          {day.toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
        <Link aria-label="Next day" href={"/?day=" + dayKey(shifted(day, 1))}>
          <ChevronRight size={16} />
        </Link>
      </div>
    </div>
  );
}

export function Timeline({ day, printers, jobs, settings }) {
  const end = shifted(day, 1);
  const length = end - day;
  const percent = (ms) => (100 * ms) / length + "%";
  const position = (from, to) => ({
    left: percent(Math.max(+from, +day) - day),
    width: percent(Math.min(+to, +end) - Math.max(+from, +day)),
  });
  const sleep = new SleepWindow(settings.sleep_start, settings.sleep_end);
  const bands = [shifted(day, -1), day]
    .map((d) => sleep.interval(d))
    .filter(([a, b]) => a < b && a < end && b > day);
  const ticks = [];
  for (let hour = 0; hour < 24; hour += 3) {
    const d = new Date(day);
    d.setHours(hour);
    ticks.push(d);
  }
  const groups = new Map(printers.map((p) => [p.id, []]));
  for (const j of jobs)
    if (j.start && j.start < end && j.finish > day)
      groups.get(j.printer_id)?.push(j);

  return (
    <Panel
      title="Printer timeline"
      icon={ChartGantt}
      aside={<DateNav day={day} />}
    >
      {!printers.length ? (
        <div className="chart-empty">
          <Image src={printer} width={168} height={168} alt="" />
          <div>
            <h3>Set up your first printer</h3>
            <p>
              Add a printer to start scheduling jobs and tracking print times.
            </p>
            <Link className="button" href="/printers">
              <Plus size={17} />
              Add printer
            </Link>
          </div>
        </div>
      ) : (
        <div
          key={dayKey(day)}
          className="scroll"
          tabIndex={0}
          role="region"
          aria-label="Daily printer assignments"
        >
          <div className="chart">
            <div className="chart-row axis">
              <strong>Printer</strong>
              <div className="track">
                {ticks.map((t) => (
                  <small key={+t} style={{ left: percent(t - day) }}>
                    {time(t)}
                  </small>
                ))}
              </div>
            </div>
            <div className="grid-lines">
              {ticks.map((t) => (
                <i key={+t} style={{ left: percent(t - day) }} />
              ))}
              {bands.map(([a, b]) => (
                <i className="sleep" key={a} style={position(a, b)} />
              ))}
              <TimeMarker start={+day} end={+end} />
            </div>
            {printers.map((p) => (
              <div className="chart-row" key={p.id}>
                <strong>
                  <Printer size={15} />
                  {p.name}
                  {!p.enabled && " (offline)"}
                </strong>
                <div className="track">
                  {groups.get(p.id).map((j) => (
                    <a
                      className={
                        "slot " +
                        (j.actual_end
                          ? "done"
                          : j.actual_start
                            ? "active"
                            : "planned")
                      }
                      href={"#job-" + j.id}
                      key={j.id}
                      title={
                        j.name + " · " + time(j.start) + "–" + time(j.finish)
                      }
                      style={position(j.start, j.finish)}
                    >
                      {j.name}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <footer className="legend">
        <span>
          <i className="planned" />
          Scheduled
        </span>
        <span>
          <i className="active" />
          Printing
        </span>
        <span>
          <i className="done" />
          Complete
        </span>
        {bands.length > 0 && (
          <span>
            <Moon size={14} />
            Sleep window · {settings.sleep_start.slice(0, 5)}–
            {settings.sleep_end.slice(0, 5)}
          </span>
        )}
      </footer>
    </Panel>
  );
}
