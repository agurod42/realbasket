import type { Action } from "solana-agent-kit";
import { z } from "zod";
import { basketBlinkMetadata, basketShareUrl } from "../blinks/action.js";
import type { Basket } from "../types.js";

export const mintBasketBlinkAction: Action = {
  name: "MINT_BASKET_BLINK",
  similes: [
    "share basket as blink",
    "create one-tap buy link",
    "make basket shareable",
    "publish basket link",
  ],
  description:
    "Serve a basket as a Blink (Solana Action): returns the action metadata (title, description with " +
    "the Realmint composite score, buy button) plus a dial.to share URL so anyone can buy the basket " +
    "in one tap from a wallet, an X feed, or another agent.",
  examples: [
    [
      {
        input: { basket: { id: "bkt_x" }, baseUrl: "https://baskets.realmint.io" },
        output: {
          status: "success",
          shareUrl: "https://dial.to/?action=solana-action:https%3A%2F%2Fbaskets.realmint.io%2Fapi%2Factions%2Fbasket%2Fbkt_x",
        },
        explanation: "Blink metadata + shareable one-tap link for the basket.",
      },
    ],
  ],
  schema: z.object({
    basket: z.any().describe("The basket object returned by BUILD_RWA_BASKET"),
    baseUrl: z.string().url().optional().describe("Blink host base URL (default: BLINK_BASE_URL env)"),
  }),
  handler: async (_agent, input) => {
    try {
      const basket = input.basket as Basket;
      const baseUrl = (input.baseUrl as string | undefined) ?? process.env.BLINK_BASE_URL ?? "http://localhost:3001";
      return {
        status: "success",
        metadata: basketBlinkMetadata(basket, baseUrl),
        shareUrl: basketShareUrl(basket, baseUrl),
      };
    } catch (err) {
      return { status: "error", message: (err as Error).message };
    }
  },
};
