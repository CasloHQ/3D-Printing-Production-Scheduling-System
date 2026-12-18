import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { execFileSync } from "node:child_process";
import { ProductionService } from "../src/server/production.mjs";
import {
  getJobs,
  getPrinters,
  getTasks,
  getProjects,
} from "../src/server/queries.mjs";
import { database } from "../src/server/db.mjs";
import { inspectFolder } from "../src/server/gcode.mjs";

function form(values) {
  const data = new FormData();
  for (const [key, items] of Object.entries(values))
    for (const item of [items].flat()) data.append(key, item);
  return data;
}

test(
  "PostgreSQL project-to-completion workflow and atomic concurrent starts",
  { skip: !process.env.TEST_DATABASE_URL },
  async () => {
    const db = new pg.Client({
      connectionString: process.env.TEST_DATABASE_URL,
    });
    await db.connect();
    const schema = "test_" + randomUUID().replaceAll("-", "");
    const root = await mkdtemp(path.join(tmpdir(), "print-gcode-"));
    try {
      await db.query("CREATE SCHEMA " + schema);
      const url = new URL(process.env.TEST_DATABASE_URL);
      url.searchParams.set("options", "-c search_path=" + schema);
      process.env.DATABASE_URL = url.href;
      process.env.GCODE_ROOT = root;
      for (let i = 0; i < 2; i++)
        execFileSync(process.execPath, ["scripts/migrate.mjs"]);
      await mkdir(path.join(root, "case"));
      await writeFile(
        path.join(root, "case", "base.gcode"),
        ";TIME:1800\nG1 X10\n",
      );
      await assert.rejects(inspectFolder(".."), /inside/);
      const project = await inspectFolder("case");
      assert.equal(project.files[0].minutes, 30);
      const service = new ProductionService();
      await service.project(
        form({
          model: "Case",
          product: "C01",
          folder: "case",
          filename: "base.gcode",
          minutes: 30,
          units: 2,
        }),
      );
      const [p] = await getProjects();
      await service.settings(form({ start: "00:00", end: "00:00", delay: 10 }));
      await service.task(
        form({ project: p.id, quantity: 5, deadline: "2025-12-01T10:00" }),
      );
      assert.equal((await getJobs()).length, 3);
      assert.equal((await getTasks())[0].eta, null);
      await service.printer(form({ name: "A", delay: 0 }));
      const jobs = await getJobs();
      assert.ok((await getTasks())[0].eta > (await getTasks())[0].deadline);
      assert.equal(+jobs[1].start, +jobs[0].finish);
      const attempts = await Promise.allSettled(
        jobs
          .slice(0, 2)
          .map((j) =>
            service.event(
              form({ id: j.id, printer: j.printer_id, event: "start" }),
            ),
          ),
      );
      assert.equal(attempts.filter((a) => a.status === "fulfilled").length, 1);
      assert.ok((await getPrinters())[0].running);
      const started = (await getJobs()).find((j) => j.actual_start);
      await assert.rejects(
        service.removeJob(form({ id: started.id })),
        /active print/,
      );
      await assert.rejects(
        service.removeTask(form({ id: started.task_id })),
        /active print/,
      );
      await assert.rejects(
        service.removePrinter(form({ id: started.printer_id })),
        /active print/,
      );
      assert.equal((await getJobs()).length, 3);
      await service.event(form({ id: started.id, event: "finish" }));
      assert.equal((await getPrinters())[0].running, null);
      assert.equal((await getTasks())[0].complete, 1);
      await service.printer(
        form({ id: jobs[0].printer_id, name: "A", delay: 0 }),
      );
      const final = await getJobs();
      assert.ok(final.find((j) => j.id === started.id).actual_end);
      assert.ok(
        final
          .filter((j) => !j.actual_start)
          .every((j) => j.printer_id === null),
      );
      await service.printer(form({ name: "B", delay: 0 }));
      const queued = (await getJobs()).find((j) => !j.actual_start);
      await service.removePrinter(form({ id: queued.printer_id }));
      assert.equal(
        (await getJobs()).find((j) => j.id === queued.id).printer,
        null,
      );
      await service.printer(form({ name: "B", delay: 0 }));
      await service.printer(form({ name: "C", delay: 0 }));
      const assigned = (await getJobs()).find((j) => j.id === queued.id);
      await service.removePrinter(form({ id: assigned.printer_id }));
      const reassigned = (await getJobs()).find((j) => j.id === queued.id);
      assert.ok(
        reassigned.printer_id && reassigned.printer_id !== assigned.printer_id,
      );
      await service.removePrinter(form({ id: started.printer_id }));
      assert.equal(
        (await getJobs()).find((j) => j.id === started.id).printer,
        "A",
      );

      await service.removeFile(form({ id: p.files[0].id }));
      assert.equal((await getProjects()).length, 0);
      assert.equal((await inspectFolder("case")).files.length, 1);
      assert.equal((await getJobs()).length, 3);
      await assert.rejects(
        service.task(
          form({ project: p.id, quantity: 1, deadline: "2026-12-01T10:00" }),
        ),
        /no active files/,
      );
      await service.removeJob(form({ id: queued.id }));
      await service.removeJob(form({ id: queued.id }));
      await assert.rejects(
        service.event(
          form({
            id: queued.id,
            printer: reassigned.printer_id,
            event: "start",
          }),
        ),
        /no longer exists/,
      );
      assert.equal((await getTasks())[0].cancelled, 1);
      assert.equal((await getJobs()).length, 2);
      await service.removeTask(form({ id: started.task_id }));
      assert.deepEqual(await getJobs(), []);
      assert.deepEqual(await getTasks(), []);

      await service.project(
        form({
          source: "device",
          model: "Case",
          product: "C01",
          folder: "case",
          filename: ["a.gcode", "b.gcode", "c.gcode"],
          exclude: "b.gcode",
          minutes: [20, 40],
          units: [1, 2],
        }),
      );
      const [replacement] = await getProjects();
      assert.deepEqual(
        replacement.files.map((file) => file.name),
        ["a.gcode", "c.gcode"],
      );
      await service.removeFile(form({ id: replacement.files[0].id }));
      await service.task(
        form({
          project: replacement.id,
          quantity: 2,
          deadline: "2026-12-01T10:00",
        }),
      );
      const remaining = await getJobs();
      assert.equal(remaining.length, 1);
      assert.equal(remaining[0].minutes, 40);
      await service.removeJob(form({ id: remaining[0].id }));
      assert.deepEqual(await getTasks(), []);
    } finally {
      if (globalThis.productionPool) await database().end();
      await db.query("DROP SCHEMA " + schema + " CASCADE");
      await db.end();
      await rm(root, { recursive: true, force: true });
    }
  },
);
