# Connect your Dexter Account to your terminal

Your Dexter Account is controlled by your passkey. Connect lets the local
OpenDexter proxy use the same hosted governed runtime for account reads and
bounded x402 execution, without copying a key or typing a password.

The local process is only a proxy. It never changes payment over to a wallet
file or environment key. Payment authority is active only when the live status
projection proves the approved connection, its limits, remaining capacity,
expiry, and revocation state.

## Before you start

You need two things:

- **The OpenDexter tool.** One command installs it (below).
- **A Dexter Account.** If you don't have one yet, create it at [dexter.cash/account](https://dexter.cash/account).

## Connect in 4 steps

### 1. Install OpenDexter

```
npm install -g @dexterai/opendexter@1.25.5
```

That's a one-time thing. If you do not want a global install, run each command
with `npx @dexterai/opendexter@1.25.5 …` instead. Both paths require
Node.js 22 or newer.

### 2. Run connect

```
opendexter connect
```

Connect opens your browser at the approval page on your Dexter Account. On a
machine without a browser, such as a server over SSH, it shows a short code
instead. Enter that code on any other device where you can sign in to your
Dexter Account.

### 3. Approve with your passkey

The page shows which app is asking and the permission it requests: the payee,
the per-payment, period and total limits, and when the permission expires.
Approve with your passkey. Back in your terminal, you'll see:

```
Connected your Dexter Account to the hosted governed x402 runtime
```

### 4. Verify authority, then see your account

```
opendexter connect status
```

Do not treat the connection as payment-ready unless status reports active
bounded payment authority with the expected limits and remaining capacity.
Then read the connected account:

```
opendexter wallet
```

You'll see your hosted balance, deposit address, and runtime-authority evidence.

## Good to know

- **No private key is copied into the terminal.** Your passkey approves the connection; there is no password to type or secret key to paste.
- **Your Dexter Account is the payment source.** Account-bound tools use the hosted session and the connection's server-verified permission. There is no local signer fallback.
- **Payments over a limit wait for you.** If a payment exceeds the connection's limits, Dexter asks you to approve it instead of paying.
- **The OAuth request is narrow.** It asks for exact scope `account.payments`; Dexter's signed `dexter_surface` token claim is separate and is not requested as a scope.
- **Old wallet files are preserved, not selected.** `opendexter wallet --legacy-recovery` can parse an existing file for validated public addresses and balance reads, but it never derives, returns, exports, or enables its private-key fields as a signer.
- **You can end access at either side.** Revoke the connection on your Account's agents page at [dexter.cash/account/agents](https://dexter.cash/account/agents). `opendexter connect disconnect` removes this terminal's stored session but does not perform the server-side revocation.
- **It works anywhere:** your laptop, or a headless server over SSH. If there's no browser on the machine, the short-code path works.
- **To fund your account,** send USDC on Solana to the deposit address `opendexter wallet` shows you. Always use that address.

## If something looks off

- **No Dexter Account yet:** create one at [dexter.cash/account](https://dexter.cash/account), then run `opendexter connect` again.
- **The code expired:** run `opendexter connect` again for a fresh one.
- **Want to disconnect?** Run `opendexter connect disconnect` to remove this terminal's session. Revoke the connection separately on your Account's agents page.
