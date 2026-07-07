import type { Basket } from "../types.js";

/**
 * Blink (Solana Actions) surface for a basket: metadata for the GET handler,
 * an actions.json rule set, and a dial.to share URL. M2 wires the POST
 * handler to return the actual multi-leg swap transaction(s) and registers
 * the host with the Dialect registry so wallets unfurl it.
 */

export interface BlinkMetadata {
  type: "action";
  icon: string;
  title: string;
  description: string;
  label: string;
  links: {
    actions: Array<{
      type: "transaction";
      label: string;
      href: string;
      parameters?: Array<{ name: string; label: string; required: boolean }>;
    }>;
  };
}

export function basketActionUrl(basket: Basket, baseUrl: string): string {
  return `${baseUrl.replace(/\/$/, "")}/api/actions/basket/${basket.id}`;
}

export function basketBlinkMetadata(basket: Basket, baseUrl: string): BlinkMetadata {
  const legsSummary = basket.legs
    .map((leg) => `${(leg.weight * 100).toFixed(0)}% ${leg.symbol}`)
    .join(" · ");
  const href = basketActionUrl(basket, baseUrl);
  return {
    type: "action",
    icon: `${baseUrl.replace(/\/$/, "")}/api/actions/basket/${basket.id}/icon.png`,
    title: `RWA basket — score ${basket.weightedComposite}/100`,
    description:
      `${legsSummary}. Risk & Rights scored by Realmint (model ${basket.scoreModelVersion}). ` +
      `Mandate: "${basket.mandate.raw}"`,
    label: `Buy for $${basket.totalUsdc} USDC`,
    links: {
      actions: [
        {
          type: "transaction",
          label: `Buy basket ($${basket.totalUsdc})`,
          href: `${href}?amount={amount}`,
          parameters: [{ name: "amount", label: "USDC amount (blank = full basket)", required: false }],
        },
      ],
    },
  };
}

/** Shareable one-tap link (works in any Blink-aware client / X feed). */
export function basketShareUrl(basket: Basket, baseUrl: string): string {
  return `https://dial.to/?action=solana-action:${encodeURIComponent(basketActionUrl(basket, baseUrl))}`;
}

/** Standard actions.json served from the Blink host's root. */
export function actionsJson() {
  return {
    rules: [{ pathPattern: "/api/actions/**", apiPath: "/api/actions/**" }],
  };
}
