import type { SolanaRwaListing } from "./types.js";

export const REALMINT_API_URL = "https://api.realmint.io";
export const REALMINT_MCP_URL = "https://mcp.realmint.io";

/** Jupiter free-tier swap API (quotes + swap-tx build). */
export const JUPITER_SWAP_API = "https://lite-api.jup.ag/swap/v1";

export const USDC_MINT_MAINNET = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
export const USDC_MINT_DEVNET = "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU";
export const USDC_DECIMALS = 6;

/**
 * Tokenized RWAs tradable on Solana, keyed by Realmint asset id.
 *
 * `verified: true` means the mint was checked against the issuer's official
 * deployment (holder count, liquidity, mint/freeze authority) — only those are
 * eligible for execution. This registry is the M1 stopgap; M2 moves it
 * server-side into Realmint's route-support table (per-venue scoring already
 * exists there for EVM chains).
 *
 * Why an allowlist at all: a Jupiter search for "OUSG", "TBILL" or "ACRED"
 * returns pump.fun impersonators with ~$2-4k of liquidity next to (or instead
 * of) the real issuance. Naive symbol matching buys the fake.
 */
export const SOLANA_RWA_REGISTRY: Record<string, SolanaRwaListing> = {
  usdy: {
    assetId: "usdy",
    mint: "A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6",
    decimals: 6,
    verified: true,
    note: "Ondo US Dollar Yield — native Solana issuance (~$2.1M Jupiter liquidity, 7.4k holders)",
  },
  syrupusdc: {
    assetId: "syrupusdc",
    mint: "AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj",
    decimals: 6,
    verified: true,
    note: "Maple syrupUSDC — native Solana issuance (~$13.2M Jupiter liquidity)",
  },
  paxg: {
    assetId: "paxg",
    mint: "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW",
    verified: false,
    note: "Bridged PAX Gold — issuer route and decimals unverified; excluded from execution until confirmed",
  },
};
