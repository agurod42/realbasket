import type { SolanaAgentKit } from "solana-agent-kit";
import { JUPITER_SWAP_API, USDC_DECIMALS, USDC_MINT_MAINNET } from "../constants.js";
import type { Basket, ExecutionPlan, JupiterQuote, LegPlan } from "../types.js";

export interface QuoteParams {
  inputMint: string;
  outputMint: string;
  amountAtomic: bigint;
  slippageBps?: number;
}

/** Live quote from Jupiter's public swap API. */
export async function getJupiterQuote(params: QuoteParams): Promise<JupiterQuote> {
  const query = new URLSearchParams({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: params.amountAtomic.toString(),
    slippageBps: String(params.slippageBps ?? 50),
    swapMode: "ExactIn",
  });
  const res = await fetch(`${JUPITER_SWAP_API}/quote?${query}`);
  if (!res.ok) throw new Error(`Jupiter quote failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as JupiterQuote;
}

export function usdcToAtomic(amountUsdc: number): bigint {
  return BigInt(Math.round(amountUsdc * 10 ** USDC_DECIMALS));
}

/**
 * Dry-run of the multi-leg buy: one Jupiter quote per executable leg
 * (USDC → asset mint). Legs without a verified Solana mint are reported as
 * skipped, never silently dropped.
 */
export async function planBasketExecution(
  basket: Basket,
  opts: { usdcMint?: string; slippageBps?: number } = {},
): Promise<ExecutionPlan> {
  const usdcMint = opts.usdcMint ?? USDC_MINT_MAINNET;
  const legs: LegPlan[] = await Promise.all(
    basket.legs.map(async (leg): Promise<LegPlan> => {
      if (!leg.mint) {
        return { leg, status: "skipped", reason: "no verified Solana mint" };
      }
      try {
        const quote = await getJupiterQuote({
          inputMint: usdcMint,
          outputMint: leg.mint,
          amountAtomic: usdcToAtomic(leg.amountUsdc),
          slippageBps: opts.slippageBps,
        });
        return { leg, status: "quoted", quote };
      } catch (err) {
        return { leg, status: "skipped", reason: (err as Error).message };
      }
    }),
  );

  const sum = (status: LegPlan["status"]) =>
    legs.filter((l) => l.status === status).reduce((acc, l) => acc + l.leg.amountUsdc, 0);

  return {
    basketId: basket.id,
    cluster: "mainnet-beta",
    legs,
    quotedUsdc: Math.round(sum("quoted") * 100) / 100,
    skippedUsdc: Math.round(sum("skipped") * 100) / 100,
    dryRun: true,
  };
}

/**
 * M2 — live execution. Builds one swap transaction per quoted leg via
 * Jupiter's /swap endpoint and signs with the agent's embedded wallet
 * (Turnkey/Privy via Solana Agent Kit's wallet interface). The `confirm`
 * callback is the human-in-the-loop gate: nothing is signed until it
 * resolves true for the whole plan.
 */
export async function executeBasketPlan(
  agent: SolanaAgentKit,
  plan: ExecutionPlan,
  opts: { confirm: (plan: ExecutionPlan) => Promise<boolean> },
): Promise<{ signatures: string[]; executed: number }> {
  const approved = await opts.confirm(plan);
  if (!approved) throw new Error("Execution rejected by human-in-the-loop confirmation");

  const signatures: string[] = [];
  for (const legPlan of plan.legs) {
    if (legPlan.status !== "quoted" || !legPlan.quote) continue;

    const res = await fetch(`${JUPITER_SWAP_API}/swap`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        quoteResponse: legPlan.quote,
        userPublicKey: agent.wallet.publicKey.toBase58(),
        dynamicComputeUnitLimit: true,
      }),
    });
    if (!res.ok) throw new Error(`Jupiter swap build failed for ${legPlan.leg.symbol} (${res.status})`);
    const { swapTransaction } = (await res.json()) as { swapTransaction: string };

    // M2 TODO: deserialize as VersionedTransaction, sign via agent.wallet,
    // send + confirm through agent.connection, retry with fresh blockhash on
    // expiry. Kept unsigned in M1 so the scaffold can never move funds.
    void swapTransaction;
    throw new Error(
      `Live signing lands in M2 — leg ${legPlan.leg.symbol} has a built swap transaction but signing is intentionally disabled in this scaffold`,
    );
  }
  return { signatures, executed: signatures.length };
}
