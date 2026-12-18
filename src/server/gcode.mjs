import { open, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { InputError, required } from "../domain/validation.mjs";

import { inspectSample } from "../domain/gcode.mjs";
export { duration } from "../domain/gcode.mjs";

export async function inspectFolder(input) {
  const folder = required(input, "folder path");
  try {
    const absolute = path.isAbsolute(folder);
    const root = absolute ? null : await realpath(process.env.GCODE_ROOT || "./gcode");
    const directory = await realpath(
      absolute ? folder : path.resolve(root, folder),
    );
    let projectFolder = directory;
    if (!absolute) {
      const relative = path.relative(root, directory);
      if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative))
        throw new InputError("Choose a relative folder inside the G-code root or enter a full path.");
      projectFolder = relative || ".";
    }
    const entries = (await readdir(directory, { withFileTypes: true }))
      .filter((f) => f.isFile() && /\.gcode$/i.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!entries.length)
      throw new InputError("This folder contains no .gcode files.");
    const files = [];
    for (const entry of entries) {
      const handle = await open(path.join(directory, entry.name), "r");
      try {
        const { size } = await handle.stat();
        const chunk = Buffer.alloc(Math.min(size, 128 * 1024));
        await handle.read(chunk, 0, chunk.length, 0);
        const head = chunk.toString();
        await handle.read(
          chunk,
          0,
          chunk.length,
          Math.max(0, size - chunk.length),
        );
        const sample = head + "\n" + chunk.toString();
        files.push(inspectSample(entry.name, sample));
      } finally {
        await handle.close();
      }
    }
    return { folder: projectFolder, files };
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError(
      "Cannot read this folder. Check that the drive is mounted and the folder path and permissions are correct.",
    );
  }
}
