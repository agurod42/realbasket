import type { Action, SolanaAgentKit } from "solana-agent-kit";
import { z } from "zod";
import { executeBasketPlan, planBasketExecution } from "../execute/jupiter.js";
import type { Basket } from "../types.js";

export const executeBasketAction: Action = {
  name: "EXECUTE_RWA_BASKET",
  similes: [
    "execute basket",
    "buy the basket",
    "run the multi-leg swap",
    "purchase rwa portfolio",
  ],
  description:
    "Execute a basket as a multi-leg USDC swap on Solana via Jupiter. Defaults to dryRun=true, which " +
    "returns live Jupiter quotes per leg (out amounts, price impact) without touching funds. With " +
    "dryRun=false it builds the swap transactions and requires explicit human-in-the-loop confirmation " +
    "before signing (live signing lands in M2 — the scaffold refuses to sign by design).",
  examples: [
    [
      {
        input: { basket: { id: "bkt_x", legs: [] }, dryRun: true },
        output: { status: "success", plan: { quotedUsdc: 200, legs: 3 } },
        explanation: "Dry-run returns one live Jupiter quote per executable leg.",
      },
    ],
  ],
  schema: z.object({
    basket: z.any().describe("The basket object returned by BUILD_RWA_BASKET"),
    dryRun: z.boolean().default(true).describe("true = quotes only (default); false = build + confirm + sign"),
    slippageBps: z.number().int().min(1).max(1000).optional(),
  }),
  handler: async (agent: SolanaAgentKit, input) => {
    try {
      const basket = input.basket as Basket;
      const plan = await planBasketExecution(basket, { slippageBps: input.slippageBps as number | undefined });
      if (input.dryRun !== false) {
        return { status: "success", plan };
      }
      const result = await executeBasketPlan(agent, plan, {
        // Default gate: refuse unless the caller wired a real confirmation UI.
        confirm: async () => false,
      });
      return { status: "success", ...result };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
