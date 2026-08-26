export const MISSING_GAS_SKIM_TREASURY =
  "HyperEVM gas-skim treasury is not configured; refusing chain-999 buy";

export class BuyRefusedError extends Error {
  /**
   * @param {string} message
   * @param {Record<string, unknown>} [details]
   */
  constructor(message, details = {}) {
    super(message);
    this.name = "BuyRefusedError";
    this.details = details;
  }
}
