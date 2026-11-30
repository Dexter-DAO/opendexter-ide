# Authentication and Account state

Keep three states separate:

1. **Connector OAuth**: whether this client may invoke protected OpenDexter
   tools.
2. **MCP session binding**: whether the authenticated MCP session is durably
   linked to the user's Dexter Account through an agent connection.
3. **Connection approval and permission**: whether the owner has approved
   this agent connection with their passkey and its live permission covers the
   payment. `dexter_account` reads that permission: whether it is active, the
   per-payment limit, what is left for the period and in total, the one payee
   it allows, the asset, and the expiry.

Success in one state does not prove either of the others. In particular, OAuth
success does not mean the connection is approved, bound, or active, or that its
permission covers a payment.

## OAuth identity

- MCP resource and audience: `https://open.dexter.cash/mcp`
- Protected-resource metadata:
  `https://open.dexter.cash/.well-known/oauth-protected-resource/mcp`
- Authorization-server issuer: `https://mcp.dexter.cash/mcp`
- Authorization-server metadata:
  `https://mcp.dexter.cash/.well-known/oauth-authorization-server/mcp`
- Access-token issuer: `https://dexter.cash`
- Protected scope: `account.payments`

The authorization-server issuer and access-token issuer are deliberately
different identities. Do not rewrite either one.

OAuth is required before MCP initialization and tool discovery. Each hosted
tool advertises canonical `securitySchemes` and the
back-compatibility `_meta.securitySchemes` mirror. An unauthenticated
initialization is refused at the transport layer with HTTP 401,
`Cache-Control: no-store`, and a Bearer challenge containing
`resource_metadata` and `scope`.

That initial HTTP 401 happens before a tool session or tool list exists. Let
the host surface its native OpenDexter Connect action and complete OAuth before
reloading discovery. An established connection whose authorization has become
stale can instead return `authentication_required` from a protected tool; let
the host resume OAuth and retry that same tool once. Do not describe the
initial transport challenge as a tool-level `authentication_required` result.

## Native client action

Use the client action already surfaced for the configured MCP:

- ChatGPT or Codex Desktop: **Connect**.
- Codex CLI: `codex mcp login opendexter`.
- Claude Code: `/mcp` or `claude mcp login opendexter`.

Use a returned hosted approval URL only for its stated Account action and
retain the original task for continuation. Approval URLs open on
`https://dexter.cash/account/agents/`: a new connection at
`/account/agents/new?request_id=…` and an existing one at
`/account/agents/aac_…`. Never relay a
personalized MCP URL, bearer token or one-time credential, or substitute an
approval URL for the configured connector.

After initial native OAuth, reload tool discovery once. After resuming OAuth on
an established connection, retry the same blocked tool once. If either still
challenges, stop and report connector OAuth as the failed layer. Do not switch
to enrollment or create a second connector.

For a valid OAuth session, use `dexter_account` to read the permission. When
`x402_check` or `x402_fetch` returns `authorization_required`, pass on its plain
message and the returned `consentUrl` on dexter.cash; the owner approves there
and the model never handles passkey material. `permission_payee_mismatch`
means the permission does not cover that seller; its message names the one
seller the agent can pay. The owner manages and revokes agent connections on
the Account's agents page at `https://dexter.cash/account/agents`.
