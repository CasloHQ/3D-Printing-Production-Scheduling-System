"use server";
import { inspectFolder } from "../server/gcode.mjs";
import { failure } from "../server/errors.mjs";

export async function scan(previous, data) {
  try {
    return await inspectFolder(data.get("folder"));
  } catch (e) {
    return failure(e);
  }
}
