import type { MarketSnapshot, RealmintAsset, RealmintScore } from "../types.js";

/**
 * SYNTHETIC fixture data — schema-accurate copies of what api.realmint.io
 * returns, with illustrative values. Used only when no REALMINT_API_KEY is
 * configured, so the plugin and demo run out of the box. The `usdy` score is
 * the documented example payload from Realmint's OpenAPI schema.
 *
 * `pump-ousg-fake` models a real phenomenon: Jupiter token search for "OUSG"
 * returns a pump.fun impersonator with ~$4k liquidity. Its score shows how
 * the engine filters it out.
 */
export const FIXTURE_ASSETS: RealmintAsset[] = [
  { id: "usdy", symbol: "USDY", name: "Ondo US Dollar Yield", category: "treasuries", issuer: "Ondo Finance" },
  { id: "tbill", symbol: "TBILL", name: "OpenEden T-Bill Vault", category: "treasuries", issuer: "OpenEden" },
  { id: "syrupusdc", symbol: "syrupUSDC", name: "Maple Syrup USDC", category: "private-credit", issuer: "Maple Finance" },
  { id: "paxg", symbol: "PAXG", name: "PAX Gold", category: "commodities", issuer: "Paxos" },
  { id: "xaut", symbol: "XAUt", name: "Tether Gold", category: "commodities", issuer: "Tether" },
  { id: "realtoken-demo", symbol: "REALT", name: "RealT Detroit Property Pool", category: "real-estate", issuer: "RealT" },
  { id: "pump-ousg-fake", symbol: "$ousg", name: "OUSG (pump.fun impersonator)", category: "treasuries", issuer: "unknown" },
];

export const FIXTURE_SCORES: Record<string, RealmintScore> = {
  usdy: {
    backing: 92, enforceability: 80, control: 70, exit: 85, liquidity: 78, social: 64,
    composite: 81, model_version: "fixture-2026-05-06a", data_completeness: 0.95,
  },
  tbill: {
    backing: 88, enforceability: 82, control: 62, exit: 74, liquidity: 65, social: 51,
    composite: 76, model_version: "fixture-2026-05-06a", data_completeness: 0.9,
  },
  syrupusdc: {
    backing: 74, enforceability: 70, control: 60, exit: 68, liquidity: 82, social: 66,
    composite: 72, model_version: "fixture-2026-05-06a", data_completeness: 0.85,
  },
  paxg: {
    backing: 90, enforceability: 78, control: 55, exit: 80, liquidity: 74, social: 60,
    composite: 78, model_version: "fixture-2026-05-06a", data_completeness: 0.92,
  },
  xaut: {
    backing: 86, enforceability: 66, control: 50, exit: 72, liquidity: 70, social: 55,
    composite: 71, model_version: "fixture-2026-05-06a", data_completeness: 0.88,
  },
  "realtoken-demo": {
    backing: 70, enforceability: 64, control: 48, exit: 42, liquidity: 35, social: 40,
    composite: 52, model_version: "fixture-2026-05-06a", data_completeness: 0.7,
  },
  "pump-ousg-fake": {
    backing: 3, enforceability: 5, control: 20, exit: 15, liquidity: 8, social: 4,
    composite: 9, model_version: "fixture-2026-05-06a", data_completeness: 0.4,
  },
};

export const FIXTURE_MARKET: MarketSnapshot[] = [
  { asset_id: "usdy", price_usd: 1.137, liquidity_usd: 2_098_000, volume_24h_usd: 310_000, source: "fixture" },
  { asset_id: "tbill", price_usd: 1.092, liquidity_usd: 850_000, volume_24h_usd: 120_000, source: "fixture" },
  { asset_id: "syrupusdc", price_usd: 1.164, liquidity_usd: 13_220_000, volume_24h_usd: 640_000, source: "fixture" },
  { asset_id: "paxg", price_usd: 4_120.5, liquidity_usd: 420_000, volume_24h_usd: 95_000, source: "fixture" },
  { asset_id: "xaut", price_usd: 4_105.2, liquidity_usd: 380_000, volume_24h_usd: 80_000, source: "fixture" },
  { asset_id: "realtoken-demo", price_usd: 52.4, liquidity_usd: 45_000, volume_24h_usd: 6_000, source: "fixture" },
  { asset_id: "pump-ousg-fake", price_usd: 0.0000064, liquidity_usd: 4_081, volume_24h_usd: 35, source: "fixture" },
];
