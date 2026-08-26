import { isConfiguredAddress, parseAddress } from "./address.js";
import { HYPEREVM_CHAIN_ID, loadHyperEvmConfig } from "./config.js";
import { BuyRefusedError, MISSING_GAS_SKIM_TREASURY } from "./errors.js";
import { requireGasSkimTreasury, splitGasSkim } from "./gas-skim.js";
import {
  encodePupfunBuyCalldata,
  isPupfunVenue,
  PUPFUN_BUY_SELECTOR,
  toWei,
} from "./pupfun.js";

/**
 * Plan a HyperEVM pupfun buy. Refuses chain-999 execution until a gas-skim
 * treasury address is configured (env `HYPEREVM_GAS_SKIM_TREASURY` or
 * `config/hyperevm.json`).
 *
 * Does not sign or broadcast. Returns the native HYPE skim transfer plus the
 * bonding-curve `buy(uint256,address)` call.
 *
 * @param {{
 *   chainId?: number,
 *   venue?: string,
 *   curve: string,
 *   amountWei: bigint | number | string,
 *   minTokensOut?: bigint | number | string,
 *   recipient: string,
 *   gasSkimTreasury?: string,
 *   gasSkimBps?: number,
 * }} request
 * @param {ReturnType<typeof loadHyperEvmConfig>} [config]
 */
export function planChain999PupfunBuy(request, config = loadHyperEvmConfig()) {
  const chainId = request.chainId ?? HYPEREVM_CHAIN_ID;
  if (chainId !== HYPEREVM_CHAIN_ID) {
    throw new BuyRefusedError(
      `refusing buy on chain ${chainId}; this planner only executes HyperEVM chain-999`,
      { chainId },
    );
  }

  if (!isPupfunVenue(request.venue)) {
    throw new BuyRefusedError(
      `refusing chain-999 buy; venue ${request.venue} is not pupfun`,
      { chainId, venue: request.venue },
    );
  }

  const treasury = requireGasSkimTreasury(
    request.gasSkimTreasury ?? config.gasSkimTreasury,
    { venue: "pupfun" },
  );

  const curve = parseAddress(request.curve);
  if (!isConfiguredAddress(curve)) {
    throw new BuyRefusedError("pupfun bonding curve address is not configured", {
      chainId,
      venue: "pupfun",
    });
  }

  const recipient = parseAddress(request.recipient);
  if (!isConfiguredAddress(recipient)) {
    throw new BuyRefusedError("pupfun buy recipient is not a valid address", {
      chainId,
      venue: "pupfun",
    });
  }

  const amountWei = toWei(request.amountWei);
  const bps = request.gasSkimBps ?? config.gasSkimBps;
  const { skimWei, buyWei } = splitGasSkim(amountWei, bps);
  const minTokensOut = toWei(request.minTokensOut ?? 0n);
  const selector = config.pupfun?.buySelector ?? PUPFUN_BUY_SELECTOR;
  const buyData = encodePupfunBuyCalldata(minTokensOut, recipient, selector);

  const skimCall =
    skimWei > 0n
      ? {
          kind: "gas-skim",
          to: treasury,
          value: skimWei.toString(),
          data: "0x",
        }
      : null;

  const buyCall = {
    kind: "pupfun-buy",
    to: curve,
    value: buyWei.toString(),
    data: buyData,
  };

  return {
    ok: true,
    chainId: HYPEREVM_CHAIN_ID,
    venue: "pupfun",
    treasury,
    amountWei: amountWei.toString(),
    gasSkimBps: bps,
    skimWei: skimWei.toString(),
    buyWei: buyWei.toString(),
    minTokensOut: minTokensOut.toString(),
    recipient,
    curve,
    calls: skimCall ? [skimCall, buyCall] : [buyCall],
  };
}

export { BuyRefusedError, MISSING_GAS_SKIM_TREASURY, loadHyperEvmConfig };
