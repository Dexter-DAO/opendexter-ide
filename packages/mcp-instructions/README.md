# @dexterai/mcp-instructions

Capability-aware operating instructions for OpenDexter, plus the roster check
that stops an MCP server from naming a tool it does not register.

Both OpenDexter servers now keep their own instruction text. They import this
package for `assertInstructionRosterParity`, which refuses to serve instructions
that name an unregistered tool:

1. **Hosted remote server** at `open.dexter.cash/mcp`
   (source: [`open-mcp-server.mjs`](https://github.com/Dexter-DAO/dexter-mcp/blob/main/open-mcp-server.mjs) in `Dexter-DAO/dexter-mcp`)
2. **Local npm-installable server** `@dexterai/opendexter`
   (source: [`packages/mcp/src/server/index.ts`](../mcp/src/server/index.ts))

The hosted server requires OAuth before tool discovery and binds each session to
the authenticated Dexter Account. The local stdio server exposes eight tools and
sends account-bound calls to the hosted runtime. It has no local payment signer.

The rendered instructions are a **prescriptive operating procedure**. They cover
intent-to-tool routing, OAuth and Account-readiness boundaries, exact
prepared-purchase handling, mode-specific receipts, failure recipes and
post-dispatch retry safety.

## Usage

```ts
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  buildServerInstructions,
  LOCAL_CAPS,
} from '@dexterai/mcp-instructions';

const server = new McpServer(
  { name: 'OpenDexter', version: VERSION },
  { instructions: buildServerInstructions(LOCAL_CAPS) },
);
```

The `LOCAL_CAPS` rendering names exactly:

```text
x402_search  x402_fetch  x402_check
x402_access  x402_wallet  dexter_portfolio
```

`HOSTED_CAPS` remains a compatibility export for consumers of version 2.4.0. The
hosted server's own descriptor is the authority for its current tools.
`opendexter settings` edits a legacy local record and has no effect on hosted
authority.

## Updating the instructions

1. Change the rendering code in `src/index.ts`.
2. Update the focused rendering and roster-parity tests.
3. Bump the version in this package's `package.json`.
4. Validate each consumer against the candidate package before any publish or
   deployment decision.

## One roster check for both servers

The hosted server deploys separately from the npm packages in this repository.
Publishing the check as a package keeps both servers on the same rule without
copying it between repositories.

## License

MIT
