import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { planChain999PupfunBuy } from "../src/buy.js";
import { loadHyperEvmConfig } from "../src/config.js";
import { BuyRefusedError, MISSING_GAS_SKIM_TREASURY } from "../src/errors.js";
import { encodePupfunBuyCalldata, PUPFUN_BUY_SELECTOR } from "../src/pupfun.js";
import { splitGasSkim } from "../src/gas-skim.js";

const TREASURY = "0x1111111111111111111111111111111111111111";
const CURVE = "0x2222222222222222222222222222222222222222";
const RECIPIENT = "0x3333333333333333333333333333333333333333";

function configured() {
  return loadHyperEvmConfig(
    { gasSkimTreasury: TREASURY, gasSkimBps: 50 },
    {},
  );
}

describe("chain-999 pupfun buy", () => {
  it("refuses when HyperEVM gas-skim treasury is not configured", () => {
    const config = loadHyperEvmConfig({ gasSkimTreasury: "" }, {});
    assert.equal(config.treasuryConfigured, false);
    assert.throws(
      () =>
        planChain999PupfunBuy(
          {
            curve: CURVE,
            amountWei: 10n ** 18n,
            recipient: RECIPIENT,
          },
          config,
        ),
      (err) => {
        assert.ok(err instanceof BuyRefusedError);
        assert.equal(err.message, MISSING_GAS_SKIM_TREASURY);
        assert.equal(
          err.message,
          "HyperEVM gas-skim treasury is not configured; refusing chain-999 buy",
        );
        assert.equal(err.details.venue, "pupfun");
        assert.equal(err.details.chainId, 999);
        return true;
      },
    );
  });

  it("refuses a zero treasury address", () => {
    const config = loadHyperEvmConfig(
      { gasSkimTreasury: "0x0000000000000000000000000000000000000000" },
      {},
    );
    assert.throws(
      () =>
        planChain999PupfunBuy(
          {
            curve: CURVE,
            amountWei: "1000",
            recipient: RECIPIENT,
          },
          config,
        ),
      (err) =>
        err instanceof BuyRefusedError &&
        err.message === MISSING_GAS_SKIM_TREASURY,
    );
  });

  it("plans a pupfun buy once the treasury is configured", () => {
    const plan = planChain999PupfunBuy(
      {
        chainId: 999,
        venue: "pupfunie",
        curve: CURVE,
        amountWei: 10_000n,
        minTokensOut: 7,
        recipient: RECIPIENT,
      },
      configured(),
    );

    assert.equal(plan.ok, true);
    assert.equal(plan.chainId, 999);
    assert.equal(plan.venue, "pupfun");
    assert.equal(plan.treasury, TREASURY);
    assert.equal(plan.gasSkimBps, 50);
    assert.equal(plan.skimWei, "50");
    assert.equal(plan.buyWei, "9950");
    assert.equal(plan.calls.length, 2);
    assert.deepEqual(plan.calls[0], {
      kind: "gas-skim",
      to: TREASURY,
      value: "50",
      data: "0x",
    });
    assert.equal(plan.calls[1].kind, "pupfun-buy");
    assert.equal(plan.calls[1].to, CURVE);
    assert.equal(plan.calls[1].value, "9950");
    assert.equal(
      plan.calls[1].data,
      encodePupfunBuyCalldata(7n, RECIPIENT, PUPFUN_BUY_SELECTOR),
    );
    assert.match(plan.calls[1].data, /^0x7deb6025/);
    assert.equal(plan.calls[1].data.length, 2 + 8 + 64 + 64);
  });

  it("omits the skim transfer when bps is zero but treasury is set", () => {
    const plan = planChain999PupfunBuy(
      {
        curve: CURVE,
        amountWei: 12345,
        recipient: RECIPIENT,
        gasSkimBps: 0,
      },
      configured(),
    );
    assert.equal(plan.calls.length, 1);
    assert.equal(plan.calls[0].kind, "pupfun-buy");
    assert.equal(plan.calls[0].value, "12345");
  });

  it("refuses non-999 chains", () => {
    assert.throws(
      () =>
        planChain999PupfunBuy(
          {
            chainId: 998,
            curve: CURVE,
            amountWei: 1,
            recipient: RECIPIENT,
          },
          configured(),
        ),
      /chain-999/,
    );
  });

  it("splits skim with integer bps math", () => {
    assert.deepEqual(splitGasSkim(1_000_000n, 50), {
      skimWei: 5_000n,
      buyWei: 995_000n,
    });
  });
});
