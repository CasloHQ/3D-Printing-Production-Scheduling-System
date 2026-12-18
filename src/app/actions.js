"use server";
import { inspectFolder } from "../server/gcode.mjs";
import { failure } from "../server/errors.mjs";

export async function scan(previous, data) {
  const input = data.get("folder");
  try {
    return { ...(await inspectFolder(input)), input };
  } catch (e) {
    return { ...failure(e), input };
  }
}
