# ggg

HyperEVM (chain 999) pupfun buy planner. Chain-999 buys are **fail-closed** until a gas-skim treasury is configured.

## Why buys were refused

HyperEVM burns both base and priority fees, so leftover native HYPE on a bundled buy has to go somewhere explicit. This planner will not build a pupfun buy unless a treasury address is set:

```
HyperEVM gas-skim treasury is not configured; refusing chain-999 buy
```

Set a non-zero HyperEVM address via env or config, then plan the buy again.

## Configure the treasury

```bash
export HYPEREVM_GAS_SKIM_TREASURY=0xYourTreasuryAddressHere
# optional: 50 = 0.50% of the HYPE spend
export HYPEREVM_GAS_SKIM_BPS=50
```

Or edit `config/hyperevm.json`:

```json
{
  "gasSkimTreasury": "0xYourTreasuryAddressHere",
  "gasSkimBps": 50
}
```

## Plan a pupfun buy

Does not sign or broadcast. Prints the gas-skim transfer (if bps > 0) and the bonding-curve `buy(uint256 minTokensOut, address to)` call (`0x7deb6025`, ADHD / pump.fun-style HyperEVM ABI).

```bash
npm test

node src/cli.js plan \
  --curve 0xCurveAddress \
  --amount-wei 100000000000000000 \
  --to 0xRecipient \
  --min-tokens 0
```

`--treasury` and `--skim-bps` override env/config for a single plan.
