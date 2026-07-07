/**
 * End-to-end demo (no wallet needed):
 *   NL mandate → Realmint scores → weighted basket → live Jupiter quotes → Blink + x402.
 *
 *   npm run demo -- "give me \$200 of safe tokenized-treasury exposure on solana"
 *
 * With REALMINT_API_KEY set, scores come live from api.realmint.io; otherwise
 * schema-accurate fixtures are used (flagged in the output). Jupiter quotes
 * are ALWAYS live — the mints in the registry are real Solana RWAs.
 */
import { buildBasket } from "../src/tools/buildBasket.js";
import { planBasketExecution } from "../src/execute/jupiter.js";
import { basketBlinkMetadata, basketShareUrl } from "../src/blinks/action.js";
import { paymentRequirements } from "../src/x402/paywall.js";

const mandate = process.argv.slice(2).join(" ") || "Give me $200 of safe tokenized-treasury exposure on Solana";

console.log("═".repeat(72));
console.log("REALMINT BASKETS — Solana Agent Kit plugin demo");
console.log("═".repeat(72));
console.log(`\nMandate: "${mandate}"\n`);

const { basket, dataMode } = await buildBasket(null, mandate);

console.log(`[1/4] Basket built (${dataMode === "live" ? "LIVE api.realmint.io scores" : "fixture scores — set REALMINT_API_KEY for live"})`);
console.log(`      id=${basket.id}  weighted composite=${basket.weightedComposite}/100  model=${basket.scoreModelVersion}\n`);
for (const leg of basket.legs) {
  console.log(
    `      ${leg.symbol.padEnd(10)} ${(leg.weight * 100).toFixed(1).padStart(5)}%  $${leg.amountUsdc.toFixed(2).padStart(8)}  ${leg.rationale}`,
  );
}
if (basket.notes.length) {
  console.log("\n      Rejected by the engine:");
  for (const note of basket.notes) console.log(`        · ${note}`);
}

console.log("\n[2/4] Execution dry-run — live Jupiter quotes (mainnet)…");
const plan = await planBasketExecution(basket);
for (const legPlan of plan.legs) {
  if (legPlan.status === "quoted" && legPlan.quote) {
    const out = Number(legPlan.quote.outAmount) / 10 ** 6;
    console.log(
      `      ${legPlan.leg.symbol.padEnd(10)} $${legPlan.leg.amountUsdc.toFixed(2)} USDC → ${out.toFixed(4)} ${legPlan.leg.symbol}` +
        `  (price impact ${Number(legPlan.quote.priceImpactPct).toFixed(4)}%)`,
    );
  } else {
    console.log(`      ${legPlan.leg.symbol.padEnd(10)} SKIPPED — ${legPlan.reason}`);
  }
}
console.log(`      quoted $${plan.quotedUsdc} / skipped $${plan.skippedUsdc} (dryRun=${plan.dryRun})`);

console.log("\n[3/4] Blink distribution");
const baseUrl = process.env.BLINK_BASE_URL ?? "https://baskets.realmint.io";
const blink = basketBlinkMetadata(basket, baseUrl);
console.log(`      title: ${blink.title}`);
console.log(`      label: ${blink.label}`);
console.log(`      share: ${basketShareUrl(basket, baseUrl)}`);

console.log("\n[4/4] x402 paywall challenge (what another agent gets on first call)");
const challenge = paymentRequirements({
  payTo: "REPLACE_WITH_TREASURY_USDC_ACCOUNT",
  priceUsdc: Number(process.env.X402_PRICE_USDC ?? 0.05),
  resource: `${baseUrl}/api/baskets/suggest`,
});
console.log(`      ${JSON.stringify(challenge.accepts[0])}`);

console.log("\nDone. M1 = everything above; M2 = signed execution + hosted Blink + settled x402.");
