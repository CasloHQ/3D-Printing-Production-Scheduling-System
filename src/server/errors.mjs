import { InputError } from "../domain/validation.mjs";

export function failure(error) {
  if (error instanceof InputError) return { error: error.message };
  if (error.code === "23505")
    return { error: "That identifier or name is already in use." };
  if (error.code === "23503")
    return {
      error: "The selected record is unavailable. Refresh and try again.",
    };
  console.error(error);
  return {
    error: "Unable to save. Check the database connection and try again.",
  };
}
