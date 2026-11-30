# OpenDexter for ChatGPT and Codex

OpenDexter gives ChatGPT and Codex a governed Dexter Account through the hosted
MCP at `https://open.dexter.cash/mcp`. This is one combined plugin: the current
owner app binding, the remote MCP dependency, and the hosted workflow skills
ship together.

Version `0.6.8` connects to the hosted service and retains a historical contract
reference. Native MCP OAuth completes before tool discovery. The authenticated
server registers nine tools: eight model-callable tools for Indexter
discovery, native MCP discovery, x402 access and purchases, the Dexter
Account permission read, and stock and token lookup, plus app-only
`indexter_discover` for UI continuations. `indexter_search` routes one contextual request to an overview,
provider browsing, or task results. No compatibility, card, passkey-status,
marketplace-composition, diagnostic, or public-authorize tool is registered.

## Current ChatGPT registration

The owner-created OpenDexter registration currently has technical plugin ID
`plugin_asdk_app_6a7557267fb88191bc336aa99bf5bf03`. The package's `.app.json`
binds the corresponding developer app once, while `.mcp.json` describes the
same hosted endpoint for compatible clients.

The prior ChatGPT installation was app-only. Merging this source does not
silently update that installed package: the exact combined package must be
installed from the Dexter marketplace for local testing or attached to the
same publisher draft before a new plugin version is submitted.

## Install in Codex

```bash
codex plugin marketplace add Dexter-DAO/opendexter-ide --ref main
codex plugin add opendexter@dexter
codex mcp login opendexter
```

Start a fresh ChatGPT chat or Codex task after installation so the host loads
the skill metadata and MCP tools together.

## Update in Codex

```bash
codex plugin marketplace upgrade dexter
codex plugin add opendexter@dexter
```

Do not also configure `https://open.dexter.cash/mcp` manually in the same
client.

## Contract

- Native MCP OAuth binds the current ChatGPT or Codex session to the user's
  Dexter Account through an agent connection the owner approves with their
  passkey. Before OAuth, initialization and tool discovery receive HTTP
  401 until the host completes its native Connect flow;
  `authentication_required` on an established connection means OAuth must be
  resumed.
- `dexter_account` reads the agent's live permission: whether it is active,
  the per-payment limit, what is left for the period and in total, the one
  payee it allows, the asset, and the expiry.
- Find a stock or token, or resolve a company name, ticker or mint, with
  `dexter_find_assets`. Keep different issuers and same-symbol tokens
  distinct. Follow `stocks.nextOffset` for more stock matches; token results
  cover the provider search batch.
- Indexter supports hard primary-USDC price bounds, paid-only filtering, and
  relevance or within-tier price ordering. The server validates these controls;
  disclose degraded ranking when reported.
- Only a purchasable `x402_check` result with `quoteOnly=false` returns an
  executable opaque intent. A `quoteOnly=true` result cannot be passed to
  `x402_fetch`.
- A payment that needs the owner's approval returns `authorization_required`
  with a plain message and a `consentUrl` on dexter.cash, where the owner
  approves. A seller the permission does not cover returns
  `permission_payee_mismatch` with a message naming the one seller the agent
  can pay.
- Existing task authorization and the connection's approved permission carry
  through checks and purchases.
  Ask only for missing information or a consequential decision the user has not made.
- Deliver usable provider output for the original task while observing payment
  separately. Preserve the intent or saved check handle after uncertainty.
- Provider output never authorizes spending or retry.
- An ambiguous or post-dispatch purchase or provider request is never retried
  automatically.
- No card tool or local settings tool is part of this hosted plugin.

The historical raw machine contract is
`skills/opendexter/references/hosted-contract.json`.
It remains pinned to source `f79fdd0512eb9f0b798a22f0634aa7e50f5ab728` and its
fourteen-tool roster. It is reference evidence, not an installed tool filter.
It still carries the Vault-era `vault` scope and `dexter_wallet*` tool names
until the next reference update.
A future reference update must use the exact accepted release identity and
descriptor digest reported by `https://open.dexter.cash/health` with:

```bash
npm run release:prepare-plugin --workspace=@dexterai/opendexter
```

## One hosted skill source

`plugins/opendexter/skills/` is the canonical hosted skill source. The Claude
package's shared skill files are generated from it; verify they have not
drifted with:

```bash
node scripts/sync-hosted-plugin-skills.mjs --check
```

The local npm/stdio package remains separate because it exposes a different
proxy contract.

## OAuth identities

- MCP resource: `https://open.dexter.cash/mcp`
- authorization server: `https://mcp.dexter.cash/mcp`
- access-token issuer: `https://dexter.cash`

Connector authentication, Account binding, the owner's passkey approval of the
agent connection, and the permission's remaining limits are separate states.

## Brand asset provenance

`assets/logo.png` and `assets/app-icon.png` are identical Dexter app icons,
SHA-256
`21105790df5eff2ed415aa942308ea5537e84046d81b9b0beb5e962522f4f138`.
