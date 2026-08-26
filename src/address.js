const ADDRESS_RE = /^0x[a-fA-F0-9]{40}$/;
const ZERO = "0x0000000000000000000000000000000000000000";

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export function parseAddress(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!ADDRESS_RE.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isConfiguredAddress(value) {
  const parsed = parseAddress(value);
  return parsed !== null && parsed !== ZERO;
}

/**
 * @param {string} address
 * @returns {string}
 */
export function strip0x(address) {
  return address.replace(/^0x/i, "");
}
