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
    } finally {
      if (globalThis.productionPool) await database().end();
      await db.query("DROP SCHEMA " + schema + " CASCADE");
      await db.end();
      await rm(root, { recursive: true, force: true });
    }
  },
);
