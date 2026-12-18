import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { inspectFolder } from "../src/server/gcode.mjs";

test("absolute project paths work even when the default drive is unavailable", async (t) => {
  const folder = await mkdtemp(path.join(tmpdir(), "print project-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const previous = process.env.GCODE_ROOT;
  t.after(() => {
    if (previous === undefined) delete process.env.GCODE_ROOT;
    else process.env.GCODE_ROOT = previous;
  });
  process.env.GCODE_ROOT = path.join(folder, "unmounted");
  await writeFile(path.join(folder, "part.gcode"), ";TIME:60\nG1 X5\n");
  const project = await inspectFolder(folder);
  assert.equal(project.folder, await realpath(folder));
  assert.deepEqual(project.files, [{ name: "part.gcode", minutes: 1 }]);
  assert.deepEqual(await inspectFolder(project.folder), project);
  process.env.GCODE_ROOT = folder;
  assert.equal((await inspectFolder(".")).folder, ".");
  await assert.rejects(inspectFolder(".."), /inside/);
});
