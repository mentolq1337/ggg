import { isConfiguredAddress, parseAddress } from "./address.js";
import { BuyRefusedError, MISSING_GAS_SKIM_TREASURY } from "./errors.js";

/**
 * Fail-closed gate for HyperEVM (chain 999) buys.
 *
 * @param {unknown} treasury
 * @param {{ venue?: string }} [context]
 * @returns {string} checksum-insensitive lowercase address
 */
export function requireGasSkimTreasury(treasury, context = {}) {
  if (isConfiguredAddress(treasury)) {
    return parseAddress(treasury);
  }
  throw new BuyRefusedError(MISSING_GAS_SKIM_TREASURY, {
    chainId: 999,
    venue: context.venue ?? "pupfun",
    reason: "missing_gas_skim_treasury",
  });
}

/**
 * Split a native HYPE spend into treasury skim + remaining buy value.
 *
 * @param {bigint} amountWei
 * @param {number} bps
 * @returns {{ skimWei: bigint, buyWei: bigint }}
 */
export function splitGasSkim(amountWei, bps) {
  if (amountWei <= 0n) {
    throw new BuyRefusedError("buy amount must be greater than 0 wei", {
      chainId: 999,
    });
  }
  if (!Number.isInteger(bps) || bps < 0 || bps > 10_000) {
    throw new Error(`gasSkimBps must be an integer in 0..10000, got ${bps}`);
  }
  const skimWei = (amountWei * BigInt(bps)) / 10_000n;
  const buyWei = amountWei - skimWei;
  if (buyWei <= 0n) {
    throw new BuyRefusedError(
      "gas-skim bps leaves no HYPE for the pupfun buy",
      { chainId: 999, bps, amountWei: amountWei.toString() },
    );
  }
  return { skimWei, buyWei };
}
