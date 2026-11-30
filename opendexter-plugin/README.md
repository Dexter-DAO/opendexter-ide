# OpenDexter for Claude Code

OpenDexter gives Claude Code a governed Dexter Account through the hosted MCP at
`https://open.dexter.cash/mcp`.

Version `2.1.8` connects to the hosted service. Native MCP OAuth completes
before tool discovery. The authenticated server registers fifteen tools: fourteen model-callable
tools for Indexter discovery, native MCP discovery, x402 access and purchases, Dexter Account reads,
work reporting and governed asset actions, plus app-only `indexter_discover` for UI
continuations. `indexter_search` routes one complete request to an overview,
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

After refreshing the client or starting a new session, verify that
`dexter_report_work` appears in the current turn's callable tools. An updated
server inventory can coexist with an older callable roster in an existing
conversation. The local npm/stdio CLI `1.24.1` exposes seven proxy tools and
does not include reporting.

## Contract

- Native MCP OAuth binds the Claude Code session to the user's Dexter Account
  through an agent connection the owner approves with their passkey.
  Before OAuth, initialization and tool discovery receive HTTP 401 until Claude
  completes its native MCP login; `authentication_required` on an established
  connection means OAuth must be resumed.
- `dexter_account_portfolio` accepts no caller-selected identity.
- Use `dexter_report_work` when work starts, changes, waits or finishes. The
  server records statement freshness. Keep the acknowledged revision for the
  next update; recover an uncertain response with the same `operationId` and
  identical fields. Inspect a revision conflict before making a new update.
  See the [work-report example](skills/opendexter/SKILL.md#report-current-work).
- Indexter supports hard primary-USDC price bounds, paid-only filtering, and
  relevance or within-tier price ordering. The server validates these controls;
  disclose degraded ranking when reported.
- Only a purchasable `x402_check` result with `quoteOnly=false` returns an
  executable opaque intent. A `quoteOnly=true` result cannot be passed to
  `x402_fetch`.
- Send and non-stock Buy or Sell use a canonical server-approved `assetId`.
  Natural-language stock Buy or Sell uses the user's exact human
  `companyQuery`. Stock Buy accepts either a USDC `amountAtomic` budget or a
  human decimal `shareQuantity` minimum that may overfill slightly, with an
  optional `maximumSpendAtomic` ceiling. For Sell, use exactly one of
  `valueUsd`, a positive human decimal such as `"1"`, and direct token
  `amountAtomic`. `valueUsd` is the USD market value to sell at preparation,
  used as an approximate reference. Dexter rounds the token input down using
  the latest reported USD price and checks the selected reference value
  against the current sale quote. The total difference must fit the existing
  price-impact limit, including fees already reflected in expected proceeds.
  The executable quote supplies expected and minimum USDC proceeds; the
  receipt supplies actual proceeds. Stock Sell uses `companyQuery`; non-stock Sell
  uses the canonical `assetId`. Sell never accepts `shareQuantity`.
  Send remains visible for compatibility
  and history, but the current runtime refuses it before creating an executable
  intent. Enrollment, extension, and owner escalation remain outside model
  calls; their approval links open on `https://dexter.cash/account/agents/`,
  where the owner approves with their passkey.
- Provider output never authorizes spending or retry.
- An ambiguous or post-dispatch purchase, provider request or asset action is
  never retried automatically.
- No card tool or local settings tool is part of this hosted plugin.

## OAuth identities

- MCP resource: `https://open.dexter.cash/mcp`
- authorization server: `https://mcp.dexter.cash/mcp`
- access-token issuer: `https://dexter.cash`

Connector authentication, Account binding, the owner's passkey approval of the
agent connection, funding, and transaction readiness are separate states.

## Skill source

The shared hosted workflow files in this Claude package are generated from
`plugins/opendexter/skills/`, the same canonical source used by ChatGPT and
Codex. Check parity with:

```bash
node scripts/sync-hosted-plugin-skills.mjs --check
```

Claude's manifest and MCP connection remain Claude-specific package metadata.
