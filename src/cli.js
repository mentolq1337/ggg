#!/usr/bin/env node
import { planChain999PupfunBuy } from "./buy.js";
import { loadHyperEvmConfig } from "./config.js";
import { BuyRefusedError } from "./errors.js";

function usage() {
  return `Usage:
  node src/cli.js plan --curve 0x... --amount-wei <wei> --to 0x... [--min-tokens 0] [--treasury 0x...] [--skim-bps 50]

Plans a HyperEVM (chain 999) pupfun buy. Refuses unless a gas-skim treasury
is set via --treasury, HYPEREVM_GAS_SKIM_TREASURY, or config/hyperevm.json.

Does not sign or broadcast.`;
}

/**
 * @param {string[]} argv
 */
function parseArgs(argv) {
  /** @type {Record<string, string>} */
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      out[key] = "true";
    } else {
      out[key] = next;
      i += 1;
    }
  }
  return out;
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === "-h" || cmd === "--help" || cmd === "help") {
    console.log(usage());
    process.exit(cmd ? 0 : 1);
  }
  if (cmd !== "plan") {
    console.error(`unknown command: ${cmd}\n\n${usage()}`);
    process.exit(1);
  }

  const args = parseArgs(rest);
  const config = loadHyperEvmConfig({
    gasSkimTreasury: args.treasury,
    gasSkimBps: args["skim-bps"],
  });

  try {
    const plan = planChain999PupfunBuy(
      {
        chainId: 999,
        venue: args.venue ?? "pupfun",
        curve: args.curve,
        amountWei: args["amount-wei"],
        minTokensOut: args["min-tokens"] ?? "0",
        recipient: args.to,
        gasSkimTreasury: args.treasury,
        gasSkimBps: args["skim-bps"] ? Number(args["skim-bps"]) : undefined,
      },
      config,
    );
    console.log(JSON.stringify(plan, null, 2));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(message);
    if (err instanceof BuyRefusedError && err.details) {
      console.error(JSON.stringify(err.details));
    }
    process.exit(1);
  }
}

main();
