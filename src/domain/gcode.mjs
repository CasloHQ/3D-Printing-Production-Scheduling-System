import { InputError } from "./validation.mjs";

export function duration(text) {
  const seconds = text.match(/^;\s*TIME:\s*([\d.]+)/im);
  if (seconds && Number(seconds[1]) > 0)
    return Math.ceil(Number(seconds[1]) / 60);
  const estimate = text.match(/^;\s*estimated printing time[^=\n]*=([^\n]+)/im);
  if (!estimate) return null;
  const units = { d: 86400, h: 3600, m: 60, s: 1 };
  const total = [
    ...estimate[1].matchAll(/(\d+(?:\.\d+)?)\s*([dhms])/gi),
  ].reduce(
    (sum, match) => sum + Number(match[1]) * units[match[2].toLowerCase()],
    0,
  );
  return total ? Math.ceil(total / 60) : null;
}

export function inspectSample(name, sample) {
  if (!/^\s*(?:N\d+\s+)?[GMT]\d+\b/im.test(sample))
    throw new InputError(name + " has no recognizable G-code commands in its header or footer.");
  return { name, minutes: duration(sample) };
}

export async function inspectSelection(selection) {
  const entries = Array.from(selection)
    .filter(file => file.webkitRelativePath.split("/").length === 2 && /\.gcode$/i.test(file.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  if (!entries.length) throw new InputError("This folder contains no .gcode files.");
  const files = [];
  for (const file of entries) {
    const length = Math.min(file.size, 128 * 1024);
    const head = await file.slice(0, length).text();
    const tail = file.size > length ? await file.slice(-length).text() : "";
    files.push(inspectSample(file.name, head + "\n" + tail));
  }
  return { folder: entries[0].webkitRelativePath.split("/")[0], files };
}
