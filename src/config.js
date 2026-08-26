import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isConfiguredAddress, parseAddress } from "./address.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_CONFIG_PATH = join(ROOT, "config", "hyperevm.json");

export const HYPEREVM_CHAIN_ID = 999;

/**
 * @param {unknown} value
 * @param {number} fallback
 * @returns {number}
 */
function parseBps(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 0 || n > 10_000) {
    throw new Error(`gasSkimBps must be an integer in 0..10000, got ${value}`);
  }
  return n;
}

/**
 * @param {string} [path]
 * @returns {Record<string, unknown>}
 */
function readJsonConfig(path = DEFAULT_CONFIG_PATH) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return {};
    }
    throw err;
  }
}

/**
 * Resolve HyperEVM gas-skim settings. Env vars win over config/hyperevm.json.
 *
 * @param {Record<string, unknown>} [overrides]
 * @param {NodeJS.ProcessEnv} [env]
 */
export function loadHyperEvmConfig(overrides = {}, env = process.env) {
  const file = readJsonConfig();
  const treasury =
    overrides.gasSkimTreasury ??
    env.HYPEREVM_GAS_SKIM_TREASURY ??
    file.gasSkimTreasury ??
    "";
  const rpcUrl =
    overrides.rpcUrl ??
    env.HYPEREVM_RPC_URL ??
    file.rpcUrl ??
    "https://rpc.hyperliquid.xyz/evm";
  const gasSkimBps = parseBps(
    overrides.gasSkimBps ?? env.HYPEREVM_GAS_SKIM_BPS ?? file.gasSkimBps,
    50,
  );

  return {
    chainId: HYPEREVM_CHAIN_ID,
    rpcUrl: String(rpcUrl),
    gasSkimTreasury: parseAddress(treasury) ?? String(treasury || "").trim(),
    gasSkimBps,
    treasuryConfigured: isConfiguredAddress(treasury),
    pupfun: {
      venue: "pupfun",
      buySelector:
        (file.pupfun && typeof file.pupfun === "object" && "buySelector" in file.pupfun
          ? String(file.pupfun.buySelector)
          : "0x7deb6025") || "0x7deb6025",
    },
  };
}
