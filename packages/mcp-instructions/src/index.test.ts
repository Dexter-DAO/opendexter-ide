import { describe, it, expect } from 'vitest';
import {
  buildServerInstructions, LOCAL_CAPS, HOSTED_CAPS,
  SERVER_INSTRUCTIONS, SERVER_INSTRUCTIONS_VERSION,
  assertInstructionRosterParity,
} from './index.js';
import pkg from '../package.json';

const local = buildServerInstructions(LOCAL_CAPS);
const legacyHosted = buildServerInstructions(HOSTED_CAPS);
// Pre-ruling caps: what a consumer still pinned to card-era behavior renders.
const cardsOnLocal = buildServerInstructions({ ...LOCAL_CAPS, hasCardTools: true, hasCardLoginStart: true });

describe('legacy HOSTED_CAPS compatibility rendering', () => {
  it('never mentions tools the legacy compatibility roster lacks', () => {
    expect(legacyHosted).not.toContain('x402_settings');
    expect(legacyHosted).not.toContain('card_login_start');
    expect(legacyHosted).not.toContain('maxAmountUsdc');
  });
  it('describes the Account permission read and no deposit or balance advice', () => {
    expect(legacyHosted).toContain("Reads this agent's live permission on the Dexter Account");
    expect(legacyHosted).toContain('the one payee it allows');
    expect(legacyHosted).not.toContain('Funding chains: Solana, Base');
    expect(legacyHosted).not.toMatch(/deposit address|Insufficient balance/);
  });
  it('routes owner approval and payee refusals to their hosted errors', () => {
    expect(legacyHosted).toContain('authorization_required with a plain message and a consentUrl on dexter.cash');
    expect(legacyHosted).toContain('permission_payee_mismatch');
    expect(legacyHosted).toContain('names the one seller the agent can pay');
  });
  it('keeps compatibility-only passkey and skill tools out of product guidance', () => {
    expect(legacyHosted).not.toContain('dexter_passkey');
    expect(legacyHosted).not.toContain('dexter_passkey_probe');
    expect(legacyHosted).not.toContain('x402_compose_skill');
    expect(legacyHosted).not.toContain('promote_skill');
  });
  it('lists no portfolio tool, which an Account session does not have', () => {
    expect(legacyHosted).not.toContain('dexter_portfolio');
    expect(legacyHosted).toContain('accepts no caller-supplied account address');
  });
  it('routes walletless users to dexter_passkey, not env vars', () => {
    expect(legacyHosted).not.toContain('DEXTER_PRIVATE_KEY');
  });
  it('uses native OAuth wording and separates account authorization from connection approval', () => {
    expect(legacyHosted).toContain("native OpenDexter Connect action");
    expect(legacyHosted).toContain("does not by itself prove that the owner has approved this agent connection");
    expect(legacyHosted).not.toMatch(/\b(?:setup|enroll) link\b|\brelay(?:ing|ed|s)?\b/i);
  });
  it('contains no hardcoded cap dollar amounts', () => {
    expect(legacyHosted).not.toMatch(/\$\s?(10|50|100) (USDC|per)/);
  });
});

describe('cards-off local and legacy compatibility renderings', () => {
  it('names zero card tools on either surface', () => {
    for (const rendering of [legacyHosted, local]) {
      expect(rendering).not.toMatch(/card_(status|issue|link_wallet|freeze|login_request_otp|login_complete|login_start)/);
    }
  });
  it('drops the Dextercard preamble claim and the provisioning section', () => {
    for (const rendering of [legacyHosted, local]) {
      expect(rendering).not.toContain('for provisioning a Dextercard');
      expect(rendering).not.toContain('Provisioning a new Dextercard');
      expect(rendering).not.toContain('Do not guess personal data');
    }
  });
  it('routes card intent to the web page (and the local wallet) instead', () => {
    expect(local).toContain('the card lives in the wallet');
    expect(legacyHosted).not.toContain('the card lives in the wallet');
    for (const rendering of [legacyHosted, local]) {
      expect(rendering).toContain('https://dexter.cash/dextercard');
    }
  });
});

describe('cards-on backward compat (hasCardTools defaulted/true)', () => {
  it('default (flag absent) keeps the card sections — existing consumers unchanged', () => {
    const { hasCardTools: _drop, ...legacyShape } = LOCAL_CAPS;
    const legacy = buildServerInstructions({ ...legacyShape, hasCardLoginStart: true });
    expect(legacy).toContain('card_status');
    expect(legacy).toContain('Provisioning a new Dextercard');
  });
  it('explicit true renders the full card machine + local fallback', () => {
    expect(cardsOnLocal).toContain('card_status');
    expect(cardsOnLocal).toContain('card_login_start');
    expect(cardsOnLocal).toContain('Do not guess personal data');
  });
});

describe('local rendering (LOCAL_CAPS)', () => {
  it('keeps spending policy in the explicit CLI instead of an MCP tool', () => {
    expect(local).not.toContain('x402_settings');
    expect(local).toContain('`opendexter settings`');
    expect(local).toContain('maxAmountUsdc');
  });
  it('keeps the env-var wallet recipe', () => {
    expect(local).toContain('DEXTER_PRIVATE_KEY');
  });
  it('uses the runtime exact-version wallet tip instead of a floating package command', () => {
    expect(local).toContain('relay its exact-version wallet setup tip');
    expect(local).not.toMatch(/npx(?:\s+-y)?\s+@dexterai\/opendexter(?:\s|@latest|@next)/);
  });
  it('describes the actual local wallet instead of a hosted-style session', () => {
    expect(local).toContain('local file-backed or environment-configured Solana/EVM wallet');
    expect(local).not.toContain('Creates or resumes a multi-chain session');
  });
  it('adds the connected portfolio while keeping passkey setup hosted-only', () => {
    expect(local).not.toContain('dexter_passkey');
    expect(local).toContain('dexter_portfolio');
    expect(local.toLowerCase()).toContain('keep portfolio value separate from spendable cash');
    expect(local).toContain('separate Dexter Account linked by `opendexter connect`');
    expect(local).toContain('x402_fetch continue to use the local file-backed or environment-configured signer');
    expect(local).not.toContain('bound to the authenticated MCP session');
  });
  it('uses only the canonical six public tool names', () => {
    for (const rendering of [local, legacyHosted]) {
      expect(rendering).not.toContain('x402_pay');
      expect(rendering).not.toContain('x402_settings');
      expect(rendering).not.toContain('dexter_passkey');
      expect(rendering).not.toContain('x402_compose_skill');
      expect(rendering).not.toContain('promote_skill');
    }
  });
  it('SERVER_INSTRUCTIONS alias equals the local rendering', () => {
    expect(SERVER_INSTRUCTIONS).toBe(local);
  });
});

describe('prepared purchase guidance', () => {
  it.each([
    ['legacy hosted compatibility', legacyHosted],
    ['local', local],
  ])('%s preserves one selected mode and forbids post-dispatch retry', (_name, rendering) => {
    for (const mode of [
      'direct_exact',
      'native_tab',
      'gateway_cash',
      'gateway_credit',
    ]) {
      expect(rendering).toContain(mode);
    }
    expect(rendering).toContain('purchaseOptions');
    expect(rendering).toContain('availability.state is ready');
    expect(rendering).toContain('preparedPurchase');
    expect(rendering).toContain('Do not reconstruct');
    expect(rendering).toContain('Never retry automatically');
    expect(rendering).toContain('purchaseReceipt');
  });
});

describe('version stamp', () => {
  it('tracks package.json exactly', () => {
    expect(SERVER_INSTRUCTIONS_VERSION).toBe(pkg.version);
  });
});

describe('assertInstructionRosterParity', () => {
  it('passes when every mentioned tool is registered', () => {
    expect(() => assertInstructionRosterParity(
      'use x402_search then x402_fetch', ['x402_search', 'x402_fetch', 'extra_tool'],
    )).not.toThrow();
  });
  it('throws naming each missing tool', () => {
    expect(() => assertInstructionRosterParity(
      'call x402_settings or card_login_start', ['x402_search'],
    )).toThrow(/x402_settings.*card_login_start|card_login_start.*x402_settings/);
  });
  it('local and legacy compatibility renderings are internally roster-safe', () => {
    const hostedRoster = ['x402_search','x402_fetch','x402_check','x402_access','x402_wallet'];
    const localRoster  = ['x402_search','x402_fetch','x402_check','x402_access','x402_wallet','dexter_portfolio'];
    expect(() => assertInstructionRosterParity(legacyHosted, hostedRoster)).not.toThrow();
    expect(() => assertInstructionRosterParity(local, localRoster)).not.toThrow();
  });
});
