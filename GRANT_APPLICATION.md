# Agentic Engineering Grant — Application Draft

Form: <https://superteam.fun/earn/grants/agentic-engineering> · Amount: 200 USDG
Fields marked `⚠️ FILL` need Agu's personal data before submitting.

---

## Step 1: Basics

**Project Title**
> Realmint Baskets — risk-scored RWA baskets for the Solana agent economy

**One Line Description**
> A Solana Agent Kit plugin that turns a plain-English mandate ("$200 of safe tokenized-treasury exposure") into a diversified basket of tokenized RWAs — scored by Realmint's live risk engine, executed via Jupiter, shareable as a one-tap Blink, and payable per-query by other agents via x402.

**TG username**
> ⚠️ FILL — t.me/&lt;username&gt;

**Wallet Address**
> ⚠️ FILL — Solana wallet

---

## Step 2: Details

**Project Details**

> **Problem.** Tokenized RWAs are arriving on Solana, but discovery is adversarial and agents are the most exposed buyers. A live Jupiter token search for "OUSG", "TBILL" or "ACRED" returns pump.fun impersonators with $2–4k of liquidity next to — or instead of — the real issuance (the top "OUSG" result today is a pump.fun token at $0.0000064). An AI agent that buys by symbol buys the fake. Beyond fraud, real RWAs differ wildly in what a holder actually gets: redeemability, transfer restrictions, issuer freeze powers, legal enforceability. No Solana-native tool scores any of that.
>
> **Solution.** Realmint is my RWA aggregator with a native Risk & Rights scoring engine — six dimensions (backing, enforceability, control, exit, liquidity, social) composited 0–100 per asset — already **live in production** at api.realmint.io / mcp.realmint.io, executing on EVM (Base + Polygon). This grant funds **Realmint Baskets**: a plugin for Solana Agent Kit (SendAI) that closes the loop on Solana — (1) parse a plain-English mandate into budget/risk/category constraints, (2) query Realmint scores and construct a score-weighted, concentration-capped basket of verified Solana RWAs (Ondo USDY, Maple syrupUSDC, …), (3) execute the multi-leg USDC swap via Jupiter behind human-in-the-loop confirmation with an embedded wallet (Turnkey/Privy), (4) serve every basket as a Blink for one-tap consumer purchase, and (5) paywall the basket-suggestion endpoint per-query via x402/USDC so other agents can consume Realmint as a paid tool.
>
> **This is a port, not a greenfield build.** Realmint's engine already treats Solana as a destination chain internally (Jupiter provider, Solana RPC/tx modules, CCTP relayer are in the production codebase), and the x402 flow already settles in production on Base via the Coinbase CDP facilitator. The grant work is the agent-facing Solana surface: the Agent Kit plugin, signed Jupiter execution, hosted Blinks, and SVM x402.
>
> **Already working at application time** (repo attached): the plugin scaffold with all four actions (`BUILD_RWA_BASKET`, `GET_BASKET_SCORE`, `EXECUTE_RWA_BASKET`, `MINT_BASKET_BLINK`), deterministic mandate parser + basket construction with 13 passing unit tests, and a runnable end-to-end demo that builds a scored basket and fetches **live Jupiter mainnet quotes** per leg ($200 USDC → 175.59 USDY at 0.0013% price impact). The demo also shows the engine rejecting a pump.fun impersonator (composite 9/100) with an explanation — the core safety property, demonstrated.

**Deadline (Asia/Calcutta)**
> ⚠️ CONFIRM — suggested: 2026-07-28 (3 weeks from kickoff)

**Proof of Work**

> - **Realmint, live in production**: realmint.io · app.realmint.io · api.realmint.io · mcp.realmint.io (MCP server, 8 public catalog tools + 6 OAuth-gated trade tools) · auth.realmint.io (self-hosted OAuth). 1,789 commits since 2026-02-25 in the main repo alone (API and web submodules excluded). `@realmint/sdk` published on npm. Executes RWA buys on Base + Polygon today.
> - **Solana groundwork already in the production engine**: Jupiter routing provider, Solana RPC/SPL/tx modules and a CCTP relayer path exist in Realmint's API codebase — this grant surfaces them to agents rather than building from zero.
> - **x402 in production on EVM**: api.realmint.io/v1/route/x402-buy settles per-query USDC payments via the Coinbase CDP facilitator on Base today; the plugin ports this proven flow to SVM.
> - **This scaffold** (repo: ⚠️ FILL github.com/agurod42/&lt;repo&gt;): built AI-first in a single session (transcript attached), compiles clean, 13/13 tests, live Jupiter quotes in the demo.
> - **Track record**: solo founder/engineer, Techstars alum, featured in CoinTelegraph & Forbes. Built MetaSoccer (token to $16M FDV; ConsenSys/Protocol Labs/Techstars-backed; 50k+ users) and a recruitment platform to 1M+ MAU. GitHub: github.com/agurod42 · agu.uy

**Personal X Profile**
> ⚠️ FILL — x.com/&lt;handle&gt;

**Personal GitHub Profile**
> github.com/agurod42

**Colosseum Crowdedness Score**
> ⚠️ FILL — visit https://colosseum.com/copilot, get the score for "Realmint Baskets", screenshot → public Google Drive link

**AI Session Transcript**
> Attach `claude-session.jsonl` (exported, sits next to this file)

---

## Step 3: Milestones

**Goals and Milestones**

> **Week 1 — M1: scored basket from a NL mandate, live data (by Jul 15)**
> - Wire the plugin to live api.realmint.io scores for Solana-listed RWAs; move the verified-mint allowlist into Realmint's route-support table (per-venue scoring already exists for EVM venues).
> - Publish `@realmint/solana-agent-kit-plugin` to npm; expose the same `build_basket` tool on mcp.realmint.io.
> - Acceptance: any NL mandate returns a weighted basket with per-asset Realmint scores, exclusion rationale, and live Jupiter quotes — no fixtures.
>
> **Week 2 — signed execution (by Jul 22)**
> - Human-in-the-loop buy: Jupiter swap transactions signed via embedded wallet (Turnkey/Privy through Agent Kit's wallet interface), explicit plan confirmation before any signature; devnet first, then a $10 mainnet smoke basket.
> - Acceptance: one mainnet transaction bundle acquiring a 2+ leg basket, linked in the repo.
>
> **Week 3 — M2: Blink distribution + x402, demo (by Jul 28)**
> - Hosted Blink endpoint (actions.json + POST returning the swap transaction), registered with Dialect so wallets/X unfurl it; basket purchase in one tap.
> - x402 paywall settled via @x402/svm: another agent pays USDC per basket query — Realmint as a paid tool in the agent economy.
> - 2–3 min demo video: mandate → basket → mainnet buy → shared Blink → paid x402 query.

**Primary KPI**
> Scored baskets served (plugin calls + paid x402 queries) — target 100 in the first 30 days after M2. Secondary: ≥1 mainnet basket execution and ≥1 third-party agent paying via x402.

**Final tranche reminder**
> Requires: Colosseum project link, GitHub repo, AI subscription receipt.
