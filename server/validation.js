export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function check(condition, message = "Ugyldige data.", status = 400) {
  if (!condition) throw new ApiError(status, message);
}

export function text(value, max = 100, optional = false) {
  if (optional && value == null) return "";
  check(typeof value === "string" && value.length <= max && (optional || value.trim()),
    `Kontroller tekstfeltet (maks ${max} tegn).`);
  return value.trim();
}

export function id(value) {
  check(["number", "string"].includes(typeof value) && /^[1-9]\d*$/.test(value)
    && Number.isSafeInteger(Number(value)), "Ugyldig ID.");
  return Number(value);
}

export function choice(value, choices) {
  check(choices.includes(value), "Ugyldig valg.");
  return value;
}

export function found(row) {
  check(row, "Fant ikke oppføringen.", 404);
  return row;
}
