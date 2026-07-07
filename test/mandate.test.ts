import { describe, expect, it } from "vitest";
import { parseMandate, RISK_PRESETS } from "../src/mandate/parse.js";

describe("parseMandate", () => {
  it("parses the canonical grant example", () => {
    const m = parseMandate("Give me $200 of safe tokenized-treasury exposure on Solana");
    expect(m.budgetUsdc).toBe(200);
    expect(m.riskProfile).toBe("conservative");
    expect(m.categories).toEqual(["treasuries"]);
    expect(m.minCompositeScore).toBe(RISK_PRESETS.conservative.minCompositeScore);
  });

  it("parses budgets in several formats", () => {
    expect(parseMandate("put $1,500.50 into gold").budgetUsdc).toBe(1500.5);
    expect(parseMandate("invest 300 USDC in anything").budgetUsdc).toBe(300);
    expect(parseMandate("50 bucks of real estate").budgetUsdc).toBe(50);
  });

  it("detects risk profiles and defaults to balanced", () => {
    expect(parseMandate("$100 degen RWA plays").riskProfile).toBe("aggressive");
    expect(parseMandate("$100 of low-risk exposure").riskProfile).toBe("conservative");
    expect(parseMandate("$100 of tokenized assets").riskProfile).toBe("balanced");
  });

  it("detects multiple categories", () => {
    const m = parseMandate("$400 split between gold and treasuries");
    expect(m.categories.sort()).toEqual(["commodities", "treasuries"]);
  });

  it("throws without a budget", () => {
    expect(() => parseMandate("buy me some safe treasuries")).toThrow(/budget/);
  });

  it("honors explicit overrides", () => {
    const m = parseMandate("$100 of safe treasuries", { budgetUsdc: 999, maxAssets: 2 });
    expect(m.budgetUsdc).toBe(999);
    expect(m.maxAssets).toBe(2);
  });
});
