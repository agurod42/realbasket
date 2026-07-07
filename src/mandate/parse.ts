import type { Mandate, RiskProfile } from "../types.js";

/**
 * Per-profile construction constraints. `minCompositeScore` follows the
 * decision thresholds Realmint documents for agents: composite >= 75 proceed,
 * 55-74 elevated friction, < 55 high risk.
 */
export const RISK_PRESETS: Record<RiskProfile, { minCompositeScore: number; maxAssets: number; minDataCompleteness: number }> = {
  conservative: { minCompositeScore: 75, maxAssets: 3, minDataCompleteness: 0.8 },
  balanced: { minCompositeScore: 60, maxAssets: 4, minDataCompleteness: 0.6 },
  aggressive: { minCompositeScore: 45, maxAssets: 5, minDataCompleteness: 0.4 },
};

const RISK_KEYWORDS: Array<[RegExp, RiskProfile]> = [
  [/\b(safe|safest|conservative|low[- ]risk|capital preservation|preserve)\b/i, "conservative"],
  [/\b(aggressive|degen|high[- ]?(yield|risk)|risky|moon)\b/i, "aggressive"],
];

const CATEGORY_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(treasur(y|ies)|t[- ]?bills?|government bonds?|yield[- ]?bearing dollars?)\b/i, "treasuries"],
  [/\b(gold|silver|metals?|commodit(y|ies))\b/i, "commodities"],
  [/\b(real[- ]?estate|property|properties|housing)\b/i, "real-estate"],
  [/\b(private[- ]?credit|lending|loans?|credit)\b/i, "private-credit"],
];

/** "$200", "200 USDC", "200 usd", "200 bucks" → 200 */
function parseBudget(raw: string): number | undefined {
  const match =
    raw.match(/\$\s*([\d,]+(?:\.\d+)?)/) ??
    raw.match(/([\d,]+(?:\.\d+)?)\s*(?:usdc|usd|dollars?|bucks?)\b/i);
  if (!match) return undefined;
  const value = Number(match[1].replaceAll(",", ""));
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/**
 * Deterministic NL-mandate parser. The calling LLM agent already produces
 * structured tool input in most cases; this parser makes the plugin's
 * behavior reproducible and unit-testable when handed a raw sentence like
 * "give me $200 of safe tokenized-treasury exposure on Solana".
 */
export function parseMandate(raw: string, overrides: Partial<Mandate> = {}): Mandate {
  const budgetUsdc = overrides.budgetUsdc ?? parseBudget(raw);
  if (budgetUsdc === undefined) {
    throw new Error(`Mandate has no budget — say e.g. "$200 of ..." (got: "${raw}")`);
  }

  let riskProfile: RiskProfile = overrides.riskProfile ?? "balanced";
  if (!overrides.riskProfile) {
    for (const [pattern, profile] of RISK_KEYWORDS) {
      if (pattern.test(raw)) {
        riskProfile = profile;
        break;
      }
    }
  }

  const categories =
    overrides.categories ??
    CATEGORY_KEYWORDS.filter(([pattern]) => pattern.test(raw)).map(([, category]) => category);

  const preset = RISK_PRESETS[riskProfile];
  return {
    raw,
    budgetUsdc,
    riskProfile,
    categories,
    maxAssets: overrides.maxAssets ?? preset.maxAssets,
    minCompositeScore: overrides.minCompositeScore ?? preset.minCompositeScore,
  };
}
