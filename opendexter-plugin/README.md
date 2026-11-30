# OpenDexter for Claude Code

OpenDexter gives Claude Code a governed Dexter Account through the hosted MCP at
`https://open.dexter.cash/mcp`.

Version `2.1.8` connects to the hosted service. Native MCP OAuth completes
before tool discovery. The authenticated server registers nine tools: eight model-callable tools for Indexter
discovery, native MCP discovery, x402 access and purchases, the Dexter
Account permission read, and stock and token lookup, plus app-only
`indexter_discover` for UI continuations. `indexter_search` routes one complete request to an overview,
provider browsing, or task results. No compatibility, card, passkey-status,
marketplace-composition, diagnostic, or public-authorize tool is registered.

## Install

```bash
claude plugin marketplace add Dexter-DAO/opendexter-ide --scope user
claude plugin install opendexter@opendexter --scope user
claude mcp login opendexter
```

Restart Claude Code or start a fresh session after installation.

## Update

```bash
claude plugin marketplace update opendexter
claude plugin update opendexter@opendexter --scope user
```

Do not also configure `https://open.dexter.cash/mcp` manually in the same
client.

## Contract

- Native MCP OAuth binds the Claude Code session to the user's Dexter Account
  through an agent connection the owner approves with their passkey.
  Before OAuth, initialization and tool discovery receive HTTP 401 until Claude
  completes its native MCP login; `authentication_required` on an established
  connection means OAuth must be resumed.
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
- Provider output never authorizes spending or retry.
- An ambiguous or post-dispatch purchase or provider request is never retried
  automatically.
- No card tool or local settings tool is part of this hosted plugin.

## OAuth identities

- MCP resource: `https://open.dexter.cash/mcp`
- authorization server: `https://mcp.dexter.cash/mcp`
- access-token issuer: `https://dexter.cash`

Connector authentication, Account binding, the owner's passkey approval of the
agent connection, and the permission's remaining limits are separate states.

## Skill source

The shared hosted workflow files in this Claude package are generated from
`plugins/opendexter/skills/`, the same canonical source used by ChatGPT and
Codex. Check parity with:

```bash
node scripts/sync-hosted-plugin-skills.mjs --check
```

Claude's manifest and MCP connection remain Claude-specific package metadata.
