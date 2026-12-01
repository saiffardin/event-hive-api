import { AppError } from "./AppError";

// Largest value a PostgreSQL INT / SERIAL column can hold
const MAX_INT_ID = 2_147_483_647;

// Turns a raw :id path param into a positive integer, or throws 400
export const parseId = (value: unknown, field = "id"): number => {
  const id =
    typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;

  if (!Number.isInteger(id) || id < 1 || id > MAX_INT_ID) {
    throw new AppError(400, "Validation Error", [
      { field, message: "Id must be a positive integer" },
    ]);
  }

  return id;
};
