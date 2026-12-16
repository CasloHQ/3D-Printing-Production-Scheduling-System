import Link from "next/link";
import { SleepWindow } from "../domain/schedule.mjs";
import { Panel } from "./display";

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
export function Timeline({ day, printers, jobs, settings }) {
  const end = shifted(day, 1);
  const length = end - day;
  const position = (from, to) => ({
    left: (100 * (Math.max(+from, +day) - day)) / length + "%",
    width: (100 * (Math.min(+to, +end) - Math.max(+from, +day))) / length + "%",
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
      aside={
        <div className="date-nav">
          <Link
            aria-label="Previous day"
            href={"/?day=" + dayKey(shifted(day, -1))}
          >
            ‹
          </Link>
          <Link href="/" title="Return to today">
            {day.toLocaleDateString("en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Link>
          <Link aria-label="Next day" href={"/?day=" + dayKey(end)}>
            ›
          </Link>
        </div>
      }
    >
      <div className="scroll">
        <div className="chart">
          <div className="chart-row axis">
            <strong>Printer</strong>
            <div className="track">
              {ticks.map((t) => (
                <small
                  key={+t}
                  style={{ left: ((t - day) / length) * 100 + "%" }}
                >
                  {time(t)}
                </small>
              ))}
            </div>
          </div>
          {printers.map((p) => (
            <div className="chart-row" key={p.id}>
              <strong>{p.name}</strong>
              <div className="track">
                {bands.map(([a, b]) => (
                  <i className="sleep" key={a} style={position(a, b)} />
                ))}
                {groups.get(p.id).map((j) => (
                  <a
                    className={
                      "slot " +
                      (j.actual_end ? "done" : j.actual_start ? "live" : "")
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
          {!printers.length && (
            <div className="chart-empty">
              <strong>Your timeline is ready for its first printer</strong>
              <Link href="/printers">Add a printer →</Link>
            </div>
          )}
        </div>
      </div>
      <footer className="legend">
        <span>
          <i />
          Scheduled
        </span>
        <span>
          <i />
          Printing
        </span>
        <span>
          <i />
          Complete
        </span>
        <span>
          <i />
          Sleep window · {settings.sleep_start.slice(0, 5)}–
          {settings.sleep_end.slice(0, 5)}
        </span>
      </footer>
    </Panel>
  );
}
