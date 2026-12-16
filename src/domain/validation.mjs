export class InputError extends Error {}
export function required(value, label) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024)
    throw new InputError("Enter a valid " + label + ".");
  return value.trim();
}
export function integer(value, label, min = 1, max = 100000) {
  const n = Number(value);
  if (
    value == null ||
    String(value).trim() === "" ||
    !Number.isInteger(n) ||
    n < min ||
    n > max
  )
    throw new InputError(
      label + " must be a whole number between " + min + " and " + max + ".",
    );
  return n;
}
export function clock(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value))
    throw new InputError("Enter a valid time.");
  return value;
}
