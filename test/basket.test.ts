import { describe, expect, it } from "vitest";
import { BasketConstructionError, computeWeights, constructBasket } from "../src/basket/construct.js";
import { SOLANA_RWA_REGISTRY } from "../src/constants.js";
import { parseMandate } from "../src/mandate/parse.js";
import { FIXTURE_ASSETS, FIXTURE_SCORES } from "../src/realmint/fixtures.js";
import type { ScoredCandidate } from "../src/types.js";

const candidates: ScoredCandidate[] = FIXTURE_ASSETS.map((asset) => ({
  asset,
  score: FIXTURE_SCORES[asset.id],
  listing: SOLANA_RWA_REGISTRY[asset.id],
}));

describe("computeWeights", () => {
  it("sums to 1 and respects the 40% cap", () => {
    const weights = computeWeights([95, 60, 50, 45]);
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    for (const w of weights) expect(w).toBeLessThanOrEqual(0.4 + 1e-9);
  });

  it("tilts toward higher scores", () => {
    const [hi, , lo] = computeWeights([90, 70, 60]);
    expect(hi).toBeGreaterThan(lo);
  });

  it("relaxes the cap to equal-weight when infeasible (2 legs)", () => {
    const weights = computeWeights([90, 60]);
    expect(weights.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    for (const w of weights) expect(w).toBeLessThanOrEqual(0.5 + 1e-9);
  });
});

describe("constructBasket", () => {
  it("builds a conservative treasury basket that conserves the budget", () => {
    const mandate = parseMandate("Give me $200 of safe tokenized-treasury exposure on Solana");
    const basket = constructBasket(candidates, mandate);

    expect(basket.legs.length).toBeGreaterThan(0);
    const total = basket.legs.reduce((acc, leg) => acc + leg.amountUsdc, 0);
    expect(total).toBeCloseTo(200, 2);
    for (const leg of basket.legs) {
      expect(leg.score.composite).toBeGreaterThanOrEqual(mandate.minCompositeScore);
      expect(leg.mint).toBeDefined();
    }
  });

  it("filters the pump.fun impersonator and explains why", () => {
    const mandate = parseMandate("$100 of treasuries", { minCompositeScore: 1 });
    const basket = constructBasket(candidates, mandate);
    expect(basket.legs.map((l) => l.assetId)).not.toContain("pump-ousg-fake");
    expect(basket.notes.join("\n")).toMatch(/pump-ousg-fake/);
  });

  it("excludes assets without a verified Solana mint", () => {
    const mandate = parseMandate("$100 of gold, aggressive");
    // paxg fixture scores high but its bridged mint is unverified → rejected.
    expect(() => constructBasket(candidates, mandate)).toThrow(BasketConstructionError);
    try {
      constructBasket(candidates, mandate);
    } catch (err) {
      const rejected = (err as BasketConstructionError).rejected;
      expect(rejected.find((r) => r.assetId === "paxg")?.reason).toMatch(/unverified/);
    }
  });

  it("throws a helpful error when the mandate is unsatisfiable", () => {
    const mandate = parseMandate("$100 of real estate", { minCompositeScore: 99 });
    expect(() => constructBasket(candidates, mandate)).toThrow(/No assets satisfy/);
  });
});
