import { parseAddress, strip0x } from "./address.js";
import { BuyRefusedError } from "./errors.js";

/** ADHD / pump.fun-style HyperEVM curve: buy(uint256 minTokensOut, address to) */
export const PUPFUN_BUY_SELECTOR = "0x7deb6025";

/**
 * @param {unknown} value
 * @returns {bigint}
 */
export function toWei(value) {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isInteger(value) || value < 0) {
      throw new BuyRefusedError("amountWei must be a non-negative integer", {
        chainId: 999,
      });
    }
    return BigInt(value);
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^0x[0-9a-fA-F]+$/.test(trimmed)) return BigInt(trimmed);
    if (/^[0-9]+$/.test(trimmed)) return BigInt(trimmed);
  }
  throw new BuyRefusedError("amountWei must be a bigint, integer, or numeric string", {
    chainId: 999,
  });
}

/**
 * Encode `buy(uint256 minTokensOut, address to)` calldata.
 *
 * @param {bigint | number | string} minTokensOut
 * @param {string} recipient
 * @param {string} [selector]
 */
export function encodePupfunBuyCalldata(
  minTokensOut,
  recipient,
  selector = PUPFUN_BUY_SELECTOR,
) {
  const to = parseAddress(recipient);
  if (!to) {
    throw new BuyRefusedError("pupfun buy recipient is not a valid address", {
      chainId: 999,
      recipient,
    });
  }
  const min = toWei(minTokensOut);
  const sel = strip0x(selector).toLowerCase().padStart(8, "0").slice(-8);
  const minWord = min.toString(16).padStart(64, "0");
  const addrWord = strip0x(to).padStart(64, "0");
  return `0x${sel}${minWord}${addrWord}`;
}

/**
 * @param {unknown} venue
 * @returns {boolean}
 */
export function isPupfunVenue(venue) {
  if (venue == null || venue === "") return true;
  const normalized = String(venue).trim().toLowerCase().replace(/[\s._-]/g, "");
  return (
    normalized === "pupfun" ||
    normalized === "pupfunie" ||
    normalized === "pumpfun" ||
    normalized === "hyperevmpupfun"
  );
}
