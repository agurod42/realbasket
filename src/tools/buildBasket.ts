import type { Action, SolanaAgentKit } from "solana-agent-kit";
import { z } from "zod";
import { constructBasket } from "../basket/construct.js";
import { SOLANA_RWA_REGISTRY } from "../constants.js";
import { parseMandate } from "../mandate/parse.js";
import { resolveDataSource } from "../realmint/client.js";
import type { Basket, Mandate, ScoredCandidate } from "../types.js";

/** Shared by the action handler and the plugin method. */
export async function buildBasket(
  _agent: SolanaAgentKit | null,
  mandateText: string,
  overrides: Partial<Mandate> = {},
): Promise<{ basket: Basket; dataMode: "live" | "fixture" }> {
  const mandate = parseMandate(mandateText, overrides);
  const source = resolveDataSource();

  const assets = await source.listAssets();
  const market = await source.listMarket(assets.map((a) => a.id));
  const marketById = new Map(market.map((m) => [m.asset_id, m]));

  const candidates: ScoredCandidate[] = (
    await Promise.all(
      assets.map(async (asset): Promise<ScoredCandidate | null> => {
        try {
          const score = await source.getScore(asset.id);
          return {
            asset,
            score,
            market: marketById.get(asset.id),
            listing: SOLANA_RWA_REGISTRY[asset.id],
          };
        } catch {
          return null; // unscored assets are simply not candidates
        }
      }),
    )
  ).filter((c): c is ScoredCandidate => c !== null);

  return { basket: constructBasket(candidates, mandate), dataMode: source.mode };
}

export const buildBasketAction: Action = {
  name: "BUILD_RWA_BASKET",
  similes: [
    "build rwa basket",
    "create tokenized asset portfolio",
    "diversify into real world assets",
    "invest in tokenized treasuries",
    "construct scored basket",
  ],
  description:
    "Turn a plain-English investment mandate (e.g. '$200 of safe tokenized-treasury exposure') into a " +
    "diversified basket of tokenized RWAs on Solana. Candidates come from Realmint's Risk & Rights " +
    "scoring engine (backing/enforceability/control/exit/liquidity/social, composite 0-100); weights are " +
    "score-proportional with a 40% per-asset cap. Returns assets, allocations, scores, and why each " +
    "excluded asset was rejected.",
  examples: [
    [
      {
        input: { mandate: "Give me $200 of safe tokenized-treasury exposure on Solana" },
        output: {
          status: "success",
          basket: {
            legs: [{ symbol: "USDY", weight: 0.53, amountUsdc: 106, composite: 81 }],
            weightedComposite: 79,
          },
        },
        explanation: "Conservative treasury mandate: only composite>=75 treasury assets, score-weighted.",
      },
    ],
  ],
  schema: z.object({
    mandate: z.string().min(1).describe("The natural-language investment mandate, including a $ budget"),
    budgetUsdc: z.number().positive().optional().describe("Override the budget parsed from the mandate"),
    maxAssets: z.number().int().min(1).max(10).optional(),
  }),
  handler: async (agent, input) => {
    try {
      const { basket, dataMode } = await buildBasket(agent, input.mandate as string, {
        budgetUsdc: input.budgetUsdc as number | undefined,
        maxAssets: input.maxAssets as number | undefined,
      });
      return { status: "success", dataMode, basket };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
