# TillBloom · Stellar Testnet

A browser-based cash register for a small café. Two customers can order the same drink at the same price. TillBloom uses a unique Stellar text memo to identify which invoice a direct USDC payment settles. A verified order updates inventory and creates a printable receipt.

## Try the demo

[Open the public register](https://tillbloom-stellar-demo.ydpyoi.chatgpt.site). Choose **Try replay** and compare the mismatched and original memo. This uses a recorded Testnet example without changing your inventory. No sign-in or wallet is needed for the replay.

## Changes in v0.6

- Invoice QR codes now encode a SEP-7 `web+stellar:pay` URI with destination, amount, test USDC asset and issuer, text memo, and the Stellar Testnet network passphrase. Manual recipient, amount, and memo entry remains available for wallets without SEP-7 support.
- Multiple invoices can stay open at once, including concurrent invoices with identical amounts. Each invoice reserves stock, and its unique memo identifies the settlement.
- Duplicate protection rejects a reused transaction hash, a reused settled memo, and a transaction containing more than one matching payment operation.
- Legacy single-pending register state migrates to the multi-invoice format.
- Horizon rate-limit, unavailable, and unreadable-response states keep the invoice open and retry automatically.

## Automatic matching in v0.4

The visible tab checks the recipient’s latest 30 transactions every 12 seconds. A matching memo triggers a full transaction and operation check. Keep the tab open. If the payment has moved out of the window, open **Check a hash manually**. Reports includes a CSV export.

A second live Testnet run detected [this 1.50 USDC payment](https://horizon-testnet.stellar.org/transactions/9949f16d33bafa7aefdac4729d613cd31b399a0d1030f9fe7ac23c91bd665b38) automatically. No hash was typed. Starting stock was edited to 19 and ended at 18 after reload. Run `node proof-v4.cjs` with the dependencies below. The separate private deployment checks each settlement again in a Worker and uses a revision-checked D1 update for the sale and stock. One stale writer receives a conflict and must reload.

## First Testnet evidence

On 19 December 2026, a separate test client sent 1.5000000 test USDC for one Milk Coffee. Horizon returned success at ledger 6330701. After reloading, the register showed 17 cups remaining from 18 and one receipt.

- [Payment on Horizon](https://horizon-testnet.stellar.org/transactions/b64c50f3321787e1b60c6c47c292d98c0b33210320d867544598d382474f1b12)
- [Payment operation](https://horizon-testnet.stellar.org/transactions/b64c50f3321787e1b60c6c47c292d98c0b33210320d867544598d382474f1b12/operations)
- Text memo `TB94ab9c38f7c64e5ab5513f69`
- Test USDC issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`

The browser test relayed Horizon GET requests through curl and used the returned JSON unchanged. The payment was signed outside the register using disposable accounts. Testnet resets can remove ledger history. Do not send funds to the example account.

## Changes in v0.5

- The active private register checks for changes every eight seconds and when it comes back into view. A stale write is rejected. Refreshing a changed register clears an unsubmitted cart, so review the order again. Close open edit forms to accept incoming changes.
- The payment watcher checks up to four candidates per pass within the latest 30 transactions. A wrong amount with the same memo no longer hides a valid payment. Use manual verification if the payment falls outside the window.
- Reports retain the drink name from the time of sale even after a menu rename.
- Two isolated browser contexts with phone and desktop viewports tested bidirectional updates against the built Worker using local SQLite. A live two-device test with an authenticated owner is still pending.

## How to run

Serve the bundled app with `python3 -m http.server 8080 -d web` and open http://localhost:8080. Use localhost or HTTPS for secure browser APIs. No build or wallet connection is required to open the app.

Run `node worker-test.mjs` with Node 24 for 24 checks using in-memory SQLite and mocked Horizon responses. Run `node test.cjs` for 34 offline checks. For the recorded payment, use Node 24, curl, and `npm ci` followed by `node proof.cjs`. The proof script reads Horizon, checks the operation and memo, recomputes the transaction hash from the envelope, and verifies the source signature. It never signs or sends payments.

To rebuild the browser dependencies after npm ci, run `npx esbuild vendor.js --bundle --minify --outfile=web/vendor.js`.

## Try a new order

1. Choose a drink in Register and select Create invoice.
2. Enter your Testnet public G address with an authorized test USDC trustline and enough capacity. Choose Create QR invoice.
3. In a separate Testnet wallet, scan the SEP-7 QR or send a direct USDC payment with the displayed amount, recipient and text memo. Manual entry works without SEP-7 or QR support.
4. Keep the invoice visible for automatic matching or paste the hash manually. An unmatched payment leaves the order open. The receipt links to Horizon. Reopen it from Reports.

## Scope

The public demo uses a single device and browser-local storage, but can keep multiple invoices open in that register. Local storage can be edited or erased, so duplicate detection there is only as trustworthy as the browser state. The private edition requires a trusted Sites identity header and D1 binding DB with the migration in drizzle. Build it with node build.mjs after configuring a Sites Worker manifest. Keep the identity header behind authenticated hosting. Local demo orders are separate and never uploaded. Neither edition signs transfers or uses mainnet. Canceling an invoice does not reverse a payment.

The catalog, cart and report layout originated in a Pi prototype. Stellar-specific work includes USDC trustline validation, unique payment memos, persistent invoices, QR details, Horizon verification, receipt links and the proof script. AI tools assisted development and testing.

## License

Original TillBloom code is released under the [MIT License](LICENSE). Third-party dependencies retain their respective terms. See [bundled notices](web/licenses.txt).


## Architecture

```text
Register UI (web/index.html)
  ├─ invoice + matching rules (web/check.js)
  ├─ Horizon watcher + SEP-7 QR (web/stellar.js)
  └─ local/cloud state sync (web/sync.js)
             │
             ├─ public demo: browser localStorage
             └─ private edition: Worker (worker.mjs) → D1 register state
                                      └─ Horizon Testnet verification
```

The register never receives a secret key and never signs a transfer. It creates an invoice, watches Horizon for a successful payment with the exact recipient, asset issuer, amount, and unique text memo, then records the sale and decrements reserved stock once.

## Why Stellar is essential

TillBloom's reconciliation depends on Stellar-specific primitives rather than treating Stellar as a generic payment button:

- Issued-asset identity distinguishes test USDC by both code and issuer.
- A unique transaction text memo separates concurrent invoices with identical totals.
- Horizon provides an independently verifiable transaction and operation record for the receipt.
- SEP-7 carries the payment request into compatible wallets without the register custodying keys or signing.

## Measured v0.6 checks

- 34 offline checks cover invoice matching, SEP-7 fields, concurrent same-amount invoices, duplicate protection, migration, and stock reservation.
- 24 Worker checks cover authenticated register state, revision conflicts, sync polling, concurrent same-amount invoices, wrong-memo rejection, and one-time stock decrement.
- Local browser checks at 390×844 and 1280×800 found no horizontal overflow or page errors. A seeded phone-viewport check displayed two open same-amount invoices, reserved stock, and a SEP-7 URI.
- The two documented Testnet transactions were rechecked on Horizon and remained successful.

These are automated/local checks, not user, sales, or mainnet evidence. A live authenticated two-device test remains pending.

## Competition disclosure

The catalog, cart, and report layout originated in a Pi prototype, as disclosed above. Stellar-specific invoice, memo matching, Horizon verification, SEP-7, multi-invoice reservation, and reconciliation work is the competition-relevant implementation. Public secondary summaries state that only work done during the hackathon is scored; the exact treatment of reused prototype components should be confirmed against the official rules or organizer before updating the submission. Do not claim the Pi prototype itself as hackathon work.

See [the 90-second demo script](docs/DEMO-90S.md).
