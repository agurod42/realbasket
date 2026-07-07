import type { Action, SolanaAgentKit } from "solana-agent-kit";
import { z } from "zod";
import { resolveDataSource } from "../realmint/client.js";
import type { RealmintScore } from "../types.js";

export async function getBasketScore(
  _agent: SolanaAgentKit | null,
  allocations: Array<{ assetId: string; weight: number }>,
): Promise<{ perAsset: Record<string, RealmintScore>; weightedComposite: number }> {
  const source = resolveDataSource();
  const totalWeight = allocations.reduce((acc, a) => acc + a.weight, 0);
  if (totalWeight <= 0) throw new Error("Allocation weights must sum to a positive number");

  const perAsset: Record<string, RealmintScore> = {};
  let weighted = 0;
  for (const { assetId, weight } of allocations) {
    const score = await source.getScore(assetId);
    perAsset[assetId] = score;
    weighted += (weight / totalWeight) * score.composite;
  }
  return { perAsset, weightedComposite: Math.round(weighted) };
}

export const getBasketScoreAction: Action = {
  name: "GET_BASKET_SCORE",
  similes: [
    "score this basket",
    "how risky is this portfolio",
    "rate these rwa assets",
    "check realmint score",
  ],
  description:
    "Fetch Realmint Risk & Rights scores (backing, enforceability, control, exit, liquidity, social, " +
    "composite 0-100) for a set of RWA allocations and compute the weighted composite. Use it to audit " +
    "an existing basket or compare candidates before building one.",
  examples: [
    [
      {
        input: { allocations: [{ assetId: "usdy", weight: 0.6 }, { assetId: "tbill", weight: 0.4 }] },
        output: { status: "success", weightedComposite: 79 },
        explanation: "Weighted composite of a two-asset treasury basket.",
      },
    ],
  ],
  schema: z.object({
    allocations: z
      .array(z.object({ assetId: z.string(), weight: z.number().positive() }))
      .min(1)
      .describe("Realmint asset ids with their basket weights (any positive scale, normalized internally)"),
  }),
  handler: async (agent, input) => {
    try {
      const result = await getBasketScore(agent, input.allocations as Array<{ assetId: string; weight: number }>);
      return { status: "success", ...result };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
