import type { Plugin, SolanaAgentKit } from "solana-agent-kit";
import { buildBasket, buildBasketAction } from "./tools/buildBasket.js";
import { executeBasketAction } from "./tools/executeBasket.js";
import { getBasketScore, getBasketScoreAction } from "./tools/getBasketScore.js";
import { mintBasketBlinkAction } from "./tools/mintBasketBlink.js";
import { planBasketExecution } from "./execute/jupiter.js";
import { basketBlinkMetadata, basketShareUrl } from "./blinks/action.js";

/**
 * Realmint Baskets — a Solana Agent Kit plugin.
 *
 *   const agent = new SolanaAgentKit(wallet, rpcUrl, {})
 *     .use(TokenPlugin)
 *     .use(RealmintBasketsPlugin);
 *
 * Mandate in, scored basket out, Jupiter execution, Blink distribution.
 */
const RealmintBasketsPlugin = {
  name: "realmint-baskets",
  methods: {
    buildBasket,
    getBasketScore,
    planBasketExecution: (_agent: SolanaAgentKit, ...args: Parameters<typeof planBasketExecution>) =>
      planBasketExecution(...args),
    mintBasketBlink: (_agent: SolanaAgentKit, ...args: Parameters<typeof basketBlinkMetadata>) => ({
      metadata: basketBlinkMetadata(...args),
      shareUrl: basketShareUrl(...args),
    }),
  },
  actions: [buildBasketAction, getBasketScoreAction, executeBasketAction, mintBasketBlinkAction],
  initialize(_agent: SolanaAgentKit): void {
    // Data source resolution is lazy (per call) so REALMINT_API_KEY can be
    // provided at any point; nothing to wire up-front.
  },
} satisfies Plugin;

export default RealmintBasketsPlugin;

export { RealmintClient, resolveDataSource } from "./realmint/client.js";
export { parseMandate, RISK_PRESETS } from "./mandate/parse.js";
export { constructBasket, filterCandidates, computeWeights, BasketConstructionError } from "./basket/construct.js";
export { getJupiterQuote, planBasketExecution, executeBasketPlan } from "./execute/jupiter.js";
export { basketBlinkMetadata, basketShareUrl, basketActionUrl, actionsJson } from "./blinks/action.js";
export { withX402Paywall, paymentRequirements } from "./x402/paywall.js";
export { SOLANA_RWA_REGISTRY, USDC_MINT_MAINNET, USDC_MINT_DEVNET } from "./constants.js";
export * from "./types.js";
