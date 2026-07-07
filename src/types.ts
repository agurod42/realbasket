/**
 * Realmint's Risk & Rights score, as returned by
 * `GET https://api.realmint.io/v1/assets/:asset_id/score`.
 *
 * Mirrors the production `ScoreResponse` schema (Realmint API, Rust/Axum).
 * All sub-scores are integers 0-100, higher = better. `composite` is a
 * weighted sum (model weights ship in Realmint's scoring_model.json policy;
 * liquidity 0.25, social 0.22, exit 0.18, backing 0.14, enforceability 0.14,
 * control 0.07 as of model 2026-05-06a).
 */
export interface RealmintScore {
  backing: number;
  enforceability: number;
  control: number;
  exit: number;
  liquidity: number;
  social: number;
  composite: number;
  model_version: string;
  /** 0.0-1.0 — how much of the scoring input data was available. */
  data_completeness: number;
}

/** Subset of Realmint's asset schema the basket engine needs. */
export interface RealmintAsset {
  id: string;
  symbol: string;
  name: string;
  /** e.g. "treasuries" | "commodities" | "private-credit" | "real-estate" */
  category: string;
  issuer?: string;
  [key: string]: unknown;
}

/** Mirrors Realmint's `AssetMarketSnapshot` (GET /v1/assets/market). */
export interface MarketSnapshot {
  asset_id: string;
  price_usd: number;
  tendency_pct_24h?: number;
  volume_24h_usd?: number | null;
  liquidity_usd?: number | null;
  source?: string;
  as_of?: string;
  [key: string]: unknown;
}

export type RiskProfile = "conservative" | "balanced" | "aggressive";

/** Structured constraints parsed from a natural-language mandate. */
export interface Mandate {
  /** Original NL text, kept for auditability. */
  raw: string;
  budgetUsdc: number;
  riskProfile: RiskProfile;
  /** Empty = any category. */
  categories: string[];
  maxAssets: number;
  /** Floor on Realmint composite score (0-100). */
  minCompositeScore: number;
}

/** An asset that survived scoring + mandate filters, ready for weighting. */
export interface ScoredCandidate {
  asset: RealmintAsset;
  score: RealmintScore;
  market?: MarketSnapshot;
  /** Solana listing (SPL mint) if the asset is tradable on Solana. */
  listing?: SolanaRwaListing;
}

/** A tokenized RWA's Solana representation. */
export interface SolanaRwaListing {
  assetId: string;
  mint: string;
  decimals?: number;
  /** Only verified listings are eligible for execution. */
  verified: boolean;
  note: string;
}

export interface BasketLeg {
  assetId: string;
  symbol: string;
  name: string;
  /** SPL mint on Solana (present when listing is known). */
  mint?: string;
  /** 0-1, all legs sum to 1. */
  weight: number;
  amountUsdc: number;
  score: RealmintScore;
  rationale: string;
}

export interface Basket {
  id: string;
  mandate: Mandate;
  legs: BasketLeg[];
  totalUsdc: number;
  /** Σ weight_i × composite_i, rounded. */
  weightedComposite: number;
  scoreModelVersion: string;
  createdAt: string;
  notes: string[];
}

export interface JupiterQuote {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: string;
  routePlan?: unknown[];
  [key: string]: unknown;
}

export type LegPlanStatus = "quoted" | "skipped";

export interface LegPlan {
  leg: BasketLeg;
  status: LegPlanStatus;
  quote?: JupiterQuote;
  reason?: string;
}

export interface ExecutionPlan {
  basketId: string;
  cluster: string;
  legs: LegPlan[];
  quotedUsdc: number;
  skippedUsdc: number;
  dryRun: boolean;
}
