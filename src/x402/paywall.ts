import { USDC_DECIMALS, USDC_MINT_MAINNET } from "../constants.js";

/**
 * x402 paywall for the basket-suggestion endpoint: other agents pay per query
 * in USDC on Solana to consume Realmint basket construction as a tool.
 *
 * Realmint already runs this exact protocol in production on Base
 * (POST api.realmint.io/v1/route/x402-buy — 402 challenge, EIP-3009
 * signature, Coinbase CDP facilitator verify/settle). This module is the SVM
 * port of that flow; M2 wires verification/settlement through @x402/svm.
 */

export interface X402Config {
  /** USDC token account (or owner) that receives payments. */
  payTo: string;
  priceUsdc: number;
  network?: "solana" | "solana-devnet";
  asset?: string;
  /** Resource URL advertised in the challenge (also used for x402 Bazaar discovery). */
  resource: string;
  description?: string;
}

export interface X402Challenge {
  x402Version: 1;
  error: "payment_required";
  accepts: Array<{
    scheme: "exact";
    network: string;
    maxAmountRequired: string;
    resource: string;
    description: string;
    payTo: string;
    asset: string;
    maxTimeoutSeconds: number;
  }>;
}

export function paymentRequirements(cfg: X402Config): X402Challenge {
  return {
    x402Version: 1,
    error: "payment_required",
    accepts: [
      {
        scheme: "exact",
        network: cfg.network ?? "solana",
        maxAmountRequired: String(Math.round(cfg.priceUsdc * 10 ** USDC_DECIMALS)),
        resource: cfg.resource,
        description: cfg.description ?? "Realmint scored RWA basket (per-query)",
        payTo: cfg.payTo,
        asset: cfg.asset ?? USDC_MINT_MAINNET,
        maxTimeoutSeconds: 60,
      },
    ],
  };
}

export type PaywalledResult<T> =
  | { status: 402; challenge: X402Challenge }
  | { status: 200; body: T };

/**
 * Wraps a handler with the 402 flow. Transport-agnostic on purpose: adapters
 * for Express/Hono/MCP just map `status`/`challenge` onto their response
 * object.
 */
export function withX402Paywall<TArgs extends unknown[], TResult>(
  cfg: X402Config,
  handler: (...args: TArgs) => Promise<TResult>,
) {
  return async (paymentHeader: string | undefined, ...args: TArgs): Promise<PaywalledResult<TResult>> => {
    if (!paymentHeader) {
      return { status: 402, challenge: paymentRequirements(cfg) };
    }
    // M2 TODO: verify + settle `paymentHeader` via @x402/svm facilitator
    // (mirror of api/src/x402/facilitator.rs on the EVM side). Until then any
    // non-empty header is treated as paid-in-dev-mode.
    return { status: 200, body: await handler(...args) };
  };
}
