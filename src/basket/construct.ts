import { RISK_PRESETS } from "../mandate/parse.js";
import type { Basket, BasketLeg, Mandate, ScoredCandidate } from "../types.js";

/** Max share of the basket a single asset can take. */
const MAX_LEG_WEIGHT = 0.4;
/** Legs below this share are dropped and their weight redistributed. */
const MIN_LEG_WEIGHT = 0.05;

export class BasketConstructionError extends Error {
  constructor(message: string, readonly rejected: Array<{ assetId: string; reason: string }>) {
    super(message);
    this.name = "BasketConstructionError";
  }
}

interface FilterResult {
  eligible: ScoredCandidate[];
  rejected: Array<{ assetId: string; reason: string }>;
}

export function filterCandidates(candidates: ScoredCandidate[], mandate: Mandate): FilterResult {
  const preset = RISK_PRESETS[mandate.riskProfile];
  const eligible: ScoredCandidate[] = [];
  const rejected: Array<{ assetId: string; reason: string }> = [];

  for (const candidate of candidates) {
    const { asset, score, listing } = candidate;
    if (mandate.categories.length && !mandate.categories.includes(asset.category)) {
      rejected.push({ assetId: asset.id, reason: `category '${asset.category}' outside mandate` });
    } else if (score.composite < mandate.minCompositeScore) {
      rejected.push({ assetId: asset.id, reason: `composite ${score.composite} < floor ${mandate.minCompositeScore}` });
    } else if (score.data_completeness < preset.minDataCompleteness) {
      rejected.push({ assetId: asset.id, reason: `data completeness ${score.data_completeness} < ${preset.minDataCompleteness}` });
    } else if (!listing) {
      rejected.push({ assetId: asset.id, reason: "no Solana listing" });
    } else if (!listing.verified) {
      rejected.push({ assetId: asset.id, reason: `Solana mint unverified (${listing.note})` });
    } else {
      eligible.push(candidate);
    }
  }
  return { eligible, rejected };
}

/**
 * Score-proportional weights with concentration caps: weight_i ∝ composite_i²
 * (quadratic tilt toward higher-scored assets), capped at MAX_LEG_WEIGHT with
 * the excess redistributed pro-rata across uncapped legs.
 */
export function computeWeights(composites: number[]): number[] {
  // With fewer than 1/MAX_LEG_WEIGHT legs the cap is infeasible (n·cap < 1),
  // so it relaxes to an equal-weight ceiling.
  const cap = Math.max(MAX_LEG_WEIGHT, 1 / composites.length);
  const raw = composites.map((c) => c * c);
  const total = raw.reduce((a, b) => a + b, 0);
  let weights = raw.map((r) => r / total);

  // Cap-and-redistribute until stable (n is tiny, so a simple loop is fine).
  for (let pass = 0; pass < weights.length; pass++) {
    const overflow = weights.reduce((acc, w) => acc + Math.max(0, w - cap), 0);
    if (overflow < 1e-9) break;
    const uncappedTotal = weights.filter((w) => w < cap).reduce((a, b) => a + b, 0);
    weights = weights.map((w) => (w >= cap ? cap : w + (overflow * w) / uncappedTotal));
  }
  return weights;
}

export function constructBasket(candidates: ScoredCandidate[], mandate: Mandate): Basket {
  const { eligible, rejected } = filterCandidates(candidates, mandate);
  if (!eligible.length) {
    throw new BasketConstructionError(
      `No assets satisfy the mandate (risk=${mandate.riskProfile}, composite>=${mandate.minCompositeScore}` +
        `${mandate.categories.length ? `, categories=${mandate.categories.join("/")}` : ""}) on Solana`,
      rejected,
    );
  }

  const selected = [...eligible]
    .sort((a, b) => b.score.composite - a.score.composite)
    .slice(0, mandate.maxAssets);

  let weights = computeWeights(selected.map((c) => c.score.composite));

  // Drop dust legs and renormalize.
  const kept = selected.filter((_, i) => weights[i] >= MIN_LEG_WEIGHT || selected.length === 1);
  if (kept.length !== selected.length) {
    weights = computeWeights(kept.map((c) => c.score.composite));
  }

  const legs: BasketLeg[] = kept.map((candidate, i) => {
    const { asset, score, listing } = candidate;
    return {
      assetId: asset.id,
      symbol: asset.symbol,
      name: asset.name,
      mint: listing?.mint,
      weight: weights[i],
      amountUsdc: Math.round(mandate.budgetUsdc * weights[i] * 100) / 100,
      score,
      rationale:
        `composite ${score.composite}/100 (backing ${score.backing}, liquidity ${score.liquidity}, ` +
        `exit ${score.exit}) → ${(weights[i] * 100).toFixed(1)}% allocation`,
    };
  });

  // Absorb rounding drift into the largest leg so amounts sum to the budget.
  const allocated = legs.reduce((acc, leg) => acc + leg.amountUsdc, 0);
  const drift = Math.round((mandate.budgetUsdc - allocated) * 100) / 100;
  if (drift !== 0) {
    const largest = legs.reduce((a, b) => (a.amountUsdc >= b.amountUsdc ? a : b));
    largest.amountUsdc = Math.round((largest.amountUsdc + drift) * 100) / 100;
  }

  const weightedComposite = Math.round(
    legs.reduce((acc, leg) => acc + leg.weight * leg.score.composite, 0),
  );

  const notes = rejected.map((r) => `excluded ${r.assetId}: ${r.reason}`);
  return {
    id: `bkt_${Math.abs(hash(`${mandate.raw}|${legs.map((l) => l.assetId).join(",")}`)).toString(36)}`,
    mandate,
    legs,
    totalUsdc: mandate.budgetUsdc,
    weightedComposite,
    scoreModelVersion: legs[0].score.model_version,
    createdAt: new Date().toISOString(),
    notes,
  };
}

function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (Math.imul(31, h) + input.charCodeAt(i)) | 0;
  }
  return h;
}
