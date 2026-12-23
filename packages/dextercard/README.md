<p align="center">
  <img src="https://raw.githubusercontent.com/Dexter-DAO/dexter-x402-sdk/main/assets/dexter-wordmark.svg" alt="Dexter" width="360">
</p>

<h1 align="center">@dexterai/dextercard</h1>

<p align="center">
  <strong>Issue and manage virtual cards for AI agents.</strong>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@dexterai/dextercard"><img src="https://img.shields.io/npm/v/@dexterai/dextercard.svg" alt="npm"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/node-%3E=18-brightgreen.svg" alt="Node"></a>
  <a href="https://dexter.cash"><img src="https://img.shields.io/badge/Dexter-dexter.cash-blueviolet" alt="Dexter"></a>
</p>

<p align="center">
  <a href="https://dexter.cash"><strong>Browse Dexter</strong></a>
</p>

---

## What is Dextercard?

Dextercard issues virtual cards against a stablecoin balance. It turns an authenticated user's stablecoins into a virtual Mastercard that spends anywhere Mastercard is accepted, with a per-wallet spend cap that you control. The SDK wraps the underlying regulated card carrier with typed methods for auth (OTP + hCaptcha), self-managed sessions with auto-refresh, encrypted credential storage, and every step of the card lifecycle (KYC onboarding, issue, reveal, link wallet, freeze, transactions).

The [`@dexterai/opendexter`](https://www.npmjs.com/package/@dexterai/opendexter) CLI uses this package for `opendexter dextercard`, and the Dexter web app uses it for its card-issuance pages. OpenDexter's `card_*` MCP tools have been removed.

---

## Install

```bash
npm install @dexterai/dextercard
```

## Quickstart

```ts
import {
  Dextercard,
  LoginFlow,
  EncryptedFileSessionStore,
  DextercardNoAccountError,
} from "@dexterai/dextercard";

const store = new EncryptedFileSessionStore(
  `${process.env.HOME}/.config/dexter/dextercard.enc`,
  process.env.DEXTERCARD_KEY!,
);

// First run: trigger OTP, exchange code, persist session.
const flow = new LoginFlow();
await flow.requestCode({ email, captchaToken });   // user solved hCaptcha
const { session } = await flow.completeWithCode({ email, code, store });

// Every subsequent run: resume.
// const session = await new LoginFlow().resume(store);

const card = new Dextercard({ session });
const user = await card.userRetrieve();           // { id, email }

try {
  const status = await card.cardRetrieve();
} catch (err) {
  if (err instanceof DextercardNoAccountError) {
    // user hasn't completed onboarding yet; send them through KYC
  } else throw err;
}
```

---

## Auth Model

### `LoginFlow`

High-level orchestration. Send the OTP, exchange the code for a session, optionally persist into a `SessionStore`, and resume across processes.

### `DextercardSession`

Long-lived session manager. Reads from a `SessionStore`, proactively refreshes JWTs before expiry, persists rotated refresh tokens. Concurrent calls coalesce into a single refresh. The `Dextercard` 401-retry path uses this to recover transparently when a JWT has been rejected mid-flight.

### `EncryptedFileSessionStore`

AES-256-GCM + scrypt encrypted file store. Pass any caller-controlled key material (passphrase, machine-bound random, KMS-fetched secret). Wrong key returns null instead of corrupting state. For environments where you've already protected the storage path with filesystem permissions, the simpler `JsonFileSessionStore` writes a plaintext 0600-mode file.

### hCaptcha

The carrier protects the OTP-trigger endpoint with hCaptcha (sitekey exported as `DEXTERCARD_HCAPTCHA_SITEKEY`). For browser callers, use `renderDextercardHCaptcha`:

```ts
import { renderDextercardHCaptcha, LoginFlow } from "@dexterai/dextercard";

const widget = await renderDextercardHCaptcha({ container: divEl });
const captchaToken = await widget.token;
widget.destroy();

await new LoginFlow().requestCode({ email, captchaToken });
```

Server-side / automation: use a captcha-solving service that returns a real hCaptcha response token, OR open a partnership with the carrier to request a captcha bypass for service-account flows.

---

## Methods

Every method on `Dextercard` maps 1:1 to a carrier tool (`POST /api/tools/<tool_name>`).

### Account

| Method | Returns |
|--------|---------|
| `userRetrieve()` | `{ id, email }` |

### Card Lifecycle

| Method | Description |
|--------|-------------|
| `cardOnboardingStart(input)` | Registers with the regulated card issuer; returns the KYC URL the user must complete in a browser. |
| `cardOnboardingCheck()` | Polls KYC status; surfaces terms URLs once verified. |
| `cardOnboardingFinish(input)` | Finalizes registration with residential address + accepted terms. |
| `cardCreate()` | Issues the virtual Mastercard. |
| `cardRetrieve()` | Current card metadata (status, last4, expiry). |
| `cardFreeze()` / `cardUnfreeze()` | Pause and resume transactions. |
| `cardReveal()` | Single-use PCI-safe URL with PAN, CVV, and expiry. |

### Wallet Linking

| Method | Description |
|--------|-------------|
| `cardWalletLink({ wallet, currency, amount })` | Delegate spend authority from a wallet to the card with a hard cap. |
| `cardWalletUnlink({ wallet, currency })` | Revoke spend authority. |
| `cardWalletCheck({ wallet, chain, currency })` | Inspect a wallet's link status. |
| `cardWalletList()` | List all wallets currently linked to the card. |

### Transactions

| Method | Description |
|--------|-------------|
| `cardTransactionList({ dateFrom?, dateTo?, page? })` | Paginated transaction history with optional date window. |

### Escape Hatch

For any tool not yet typed by the client:

```ts
const data = await card.call<MyResponse>("some_new_tool", { foo: 1 });
```

---

## Errors

All non-2xx responses throw `DextercardApiError` or one of its subclasses:

| Class | When |
|-------|------|
| `DextercardNoAccountError` | User hasn't completed onboarding yet. The agent should suggest the issuance flow. |
| `DextercardRegionUnavailableError` | The carrier's message says cards are not yet available for a named country. `region` holds that country code. |
| `DextercardApiError` | Everything else (KYC failures, carrier errors, etc.). |

Every class exposes `tool`, `status`, and the raw `payload`.

---

## Region Availability

Card issuance is gated by the underlying carrier and the regulated card issuer. When this package was published in May 2026, the open regions were the **United Kingdom** and **LATAM**, with the **United States** and **EU** on the carrier's roadmap. When the carrier's message names a closed region, `cardOnboardingStart()` throws `DextercardRegionUnavailableError`.

The SDK leaves region checks to the carrier. Every request reaches the carrier, so availability can change without an SDK release.

---

## Status

`0.5.x` pins request shapes to the carrier's documented input surface. Response shapes are typed loosely for endpoints that require a provisioned card.

---

## Links

- [Dexter](https://dexter.cash)
- [@dexterai/opendexter](https://www.npmjs.com/package/@dexterai/opendexter), the CLI that uses this SDK
- [X](https://x.com/dexteraisol)
- [Telegram](https://t.me/dexterdao)

## License

MIT
