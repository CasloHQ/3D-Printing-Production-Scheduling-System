import { ProductionScheduler } from "../domain/schedule.mjs";
import { InputError, required, integer, clock } from "../domain/validation.mjs";
import { inspectFolder } from "./gcode.mjs";
import { transaction } from "./db.mjs";

const capacitySQL = `SELECT p.*, max(COALESCE(j.actual_end, greatest(now(), j.actual_start + f.minutes * interval '1 minute'))) FILTER (WHERE j.actual_start IS NOT NULL) AS last_end
  FROM printers p LEFT JOIN jobs j ON j.printer_id=p.id AND j.actual_start IS NOT NULL
  LEFT JOIN files f ON f.id=j.file_id WHERE p.removed_at IS NULL GROUP BY p.id ORDER BY p.id`;

async function recalculate(db) {
  const { rows: jobs } =
    await db.query(`SELECT j.id,f.minutes,t.deadline FROM jobs j JOIN files f ON f.id=j.file_id
    JOIN tasks t ON t.id=j.task_id WHERE j.actual_start IS NULL AND j.removed_at IS NULL`);
  const { rows: printers } = await db.query(capacitySQL);
  const {
    rows: [settings],
  } = await db.query("SELECT * FROM settings");
  const slots = new ProductionScheduler().plan(
    jobs,
    printers,
    settings,
    new Date(),
  );
  if (!slots.length) {
    await db.query(
      "UPDATE jobs SET printer_id=NULL,planned_start=NULL,planned_end=NULL WHERE actual_start IS NULL AND printer_id IS NOT NULL AND removed_at IS NULL",
    );
    return;
  }
  await db.query(
    `UPDATE jobs j SET printer_id=s.printer,planned_start=s.start,planned_end=s."end"
    FROM jsonb_to_recordset($1) AS s(id int, printer int, start timestamptz,"end" timestamptz) WHERE j.id=s.id`,
    [JSON.stringify(slots)],
  );
}

async function removeJobs(column, id) {
  await transaction(async (db) => {
    const { rows: [work] } = await db.query(
      `SELECT bool_or(actual_start IS NOT NULL AND actual_end IS NULL) AS running,
              bool_or(actual_start IS NULL) AS queued
       FROM jobs WHERE ${column}=$1 AND removed_at IS NULL`,
      [id],
    );
    if (work.running)
      throw new InputError("Finish the active print before removing this work.");
    await db.query(
      `UPDATE jobs SET removed_at=now() WHERE ${column}=$1 AND removed_at IS NULL`,
      [id],
    );
    if (work.queued) await recalculate(db);
  });
}

export class ProductionService {
  async removeFile(data) {
    const id = integer(data.get("id"), "File", 1, 2147483647);
    await transaction(async (db) => {
      const { rows: [file] } = await db.query(
        "UPDATE files SET removed_at=now() WHERE id=$1 AND removed_at IS NULL RETURNING project_id",
        [id],
      );
      if (!file) return;
      await db.query(
        `UPDATE projects SET removed_at=now() WHERE id=$1
         AND NOT EXISTS (SELECT 1 FROM files WHERE project_id=$1 AND removed_at IS NULL)`,
        [file.project_id],
      );
    });
  }

  async removePrinter(data) {
    const id = integer(data.get("id"), "Printer", 1, 2147483647);
    await transaction(async (db) => {
      const running = await db.query(
        "SELECT 1 FROM jobs WHERE printer_id=$1 AND actual_start IS NOT NULL AND actual_end IS NULL",
        [id],
      );
      if (running.rowCount)
        throw new InputError("Finish the active print before removing this printer.");
      const result = await db.query(
        "UPDATE printers SET removed_at=now(), enabled=false WHERE id=$1 AND removed_at IS NULL",
        [id],
      );
      if (result.rowCount) await recalculate(db);
    });
  }

  async removeJob(data) {
    await removeJobs("id", integer(data.get("id"), "Job", 1, 2147483647));
  }

  async removeTask(data) {
    await removeJobs("task_id", integer(data.get("id"), "Task", 1, 2147483647));
  }

  async project(data) {
    const device = data.get("source") === "device";
    const folder = required(data.get("folder"), "folder path");
    const filed = data.getAll("filename");
    if (device && (!filed.length || new Set(filed).size !== filed.length ||
        filed.some(name => typeof name !== "string" || !/^[^/\\\x00]+\.gcode$/i.test(name))))
      throw new InputError("Select a folder containing valid G-code filenames.");
    const project = device
      ? { folder, files: filed.map(name => ({ name })) }
      : await inspectFolder(folder);
    if (!device && (
      filed.length !== project.files.length ||
      filed.some((v, i) => v !== project.files[i].name)
    ))
      throw new InputError(
        "Folder contents changed. Inspect the folder again.",
      );
    const excluded = new Set(data.getAll("exclude"));
    const included = project.files.filter((file) => !excluded.has(file.name));
    if (!included.length) throw new InputError("Include at least one G-code file.");
    const minutes = data.getAll("minutes"),
      units = data.getAll("units");
    await transaction(async (db) => {
      const {
        rows: [p],
      } = await db.query(
        "INSERT INTO projects(model,product,folder) VALUES ($1,$2,$3) RETURNING id",
        [
          required(data.get("model"), "model name"),
          required(data.get("product"), "product ID"),
          project.folder,
        ],
      );
      for (const [i, file] of included.entries())
        await db.query(
          "INSERT INTO files(project_id,name,minutes,units) VALUES ($1,$2,$3,$4)",
          [
            p.id,
            file.name,
            integer(minutes[i], "Duration"),
            integer(units[i], "Units per file"),
          ],
        );
    });
  }

  async task(data) {
    const project = integer(data.get("project"), "Project");
    const quantity = integer(data.get("quantity"), "Quantity");
    const raw = required(data.get("deadline"), "deadline");
    const deadline = new Date(raw);
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(raw) || !Number.isFinite(+deadline))
      throw new InputError("Enter a valid local deadline.");
    await transaction(async (db) => {
      const {
        rows: [task],
      } = await db.query(
        "INSERT INTO tasks(project_id,quantity,deadline) VALUES ($1,$2,$3) RETURNING id",
        [project, quantity, deadline],
      );
      const jobs = await db.query(
        `INSERT INTO jobs(task_id,file_id) SELECT $1,f.id FROM files f
        CROSS JOIN LATERAL generate_series(1,($2::int+f.units-1)/f.units) WHERE f.project_id=$3 AND f.removed_at IS NULL`,
        [task.id, quantity, project],
      );
      if (!jobs.rowCount)
        throw new InputError("This project has no active files. Choose another project.");
      await recalculate(db);
    });
  }

  async printer(data) {
    const name = required(data.get("name"), "printer name");
    const raw = data.get("delay");
    const delay = raw === "" ? null : integer(raw, "Printer delay", 0, 1440);
    await transaction(async (db) => {
      if (data.get("id")) {
        const result = await db.query(
          "UPDATE printers SET name=$1,delay_minutes=$2,enabled=$3 WHERE id=$4 AND removed_at IS NULL",
          [
            name,
            delay,
            data.get("enabled") === "on",
            integer(data.get("id"), "Printer"),
          ],
        );
        if (!result.rowCount) throw new InputError("Printer no longer exists.");
      } else
        await db.query(
          "INSERT INTO printers(name,delay_minutes) VALUES($1,$2)",
          [name, delay],
        );
      await recalculate(db);
    });
  }

  async settings(data) {
    await transaction(async (db) => {
      await db.query(
        "UPDATE settings SET sleep_start=$1,sleep_end=$2,delay_minutes=$3",
        [
          clock(data.get("start")),
          clock(data.get("end")),
          integer(data.get("delay"), "Changeover delay", 0, 1440),
        ],
      );
      await recalculate(db);
    });
  }

  async event(data) {
    const id = integer(data.get("id"), "Job");
    const event = data.get("event");
    await transaction(async (db) => {
      const {
        rows: [job],
      } = await db.query("SELECT * FROM jobs WHERE id=$1 AND removed_at IS NULL", [id]);
      if (!job) throw new InputError("Job no longer exists.");
      if (event === "start" && !job.actual_start) {
        if (Number(data.get("printer")) !== job.printer_id)
          throw new InputError(
            "The printer assignment changed. Refresh the schedule before starting.",
          );
        if (job.printer_id == null)
          throw new InputError("Enable a printer to schedule this job.");
        const {
          rows: [previous],
        } = await db.query(
          `SELECT count(*) FILTER(WHERE j.actual_start IS NOT NULL AND actual_end IS NULL) AS running,
          max(actual_end) + coalesce(p.delay_minutes,s.delay_minutes)*interval '1 minute' AS ready
          FROM printers p JOIN settings s ON true LEFT JOIN jobs j ON j.printer_id=p.id AND j.actual_start IS NOT NULL
          WHERE p.id=$1 GROUP BY p.delay_minutes,s.delay_minutes`,
          [job.printer_id],
        );
        if (+previous.running)
          throw new InputError(
            "Complete the running job on this printer first.",
          );
        if (previous.ready && +previous.ready > Date.now())
          throw new InputError(
            "The printer is still in its changeover interval.",
          );
        await db.query(
          "UPDATE jobs SET actual_start=clock_timestamp() WHERE id=$1",
          [id],
        );
      } else if (event === "finish" && job.actual_start && !job.actual_end) {
        await db.query(
          "UPDATE jobs SET actual_end=clock_timestamp() WHERE id=$1",
          [id],
        );
      } else return;
      await recalculate(db);
    });
  }
}
