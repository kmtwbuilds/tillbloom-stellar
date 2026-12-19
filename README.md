# TillBloom · Stellar Testnet

A browser-based cash register for a small café. Two customers can order the same drink at the same price. TillBloom uses a unique Stellar text memo to identify which invoice a direct USDC payment settles. A verified order updates inventory and creates a printable receipt.

## Try the demo

[Open the public register](https://tillbloom-stellar-demo.ydpyoi.chatgpt.site). Choose **Try replay** and compare the mismatched and original memo. This uses a recorded Testnet example without changing your inventory. No sign-in or wallet is needed for the replay.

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

Run `node worker-test.mjs` with Node 24 for 14 checks using in-memory SQLite and mocked Horizon responses. Run `node test.cjs` for 18 offline checks. For the recorded payment, use Node 24, curl, and `npm ci` followed by `node proof.cjs`. The proof script reads Horizon, checks the operation and memo, recomputes the transaction hash from the envelope, and verifies the source signature. It never signs or sends payments.

To rebuild the browser dependencies after npm ci, run `npx esbuild vendor.js --bundle --minify --outfile=web/vendor.js`.

## Try a new order

1. Choose a drink in Register and select Create invoice.
2. Enter your Testnet public G address with an authorized test USDC trustline and enough capacity. Choose Create QR invoice.
3. In a separate Testnet wallet send a direct USDC payment with the displayed amount, recipient and text memo. The QR encodes JSON for invoice readers. Manual entry works without a QR reader.
4. Keep the invoice visible for automatic matching or paste the hash manually. An unmatched payment leaves the order open. The receipt links to Horizon. Reopen it from Reports.

## Scope

The public demo uses a single device, one tab and one pending order. Local storage can be edited or erased. Duplicate detection is local. The private edition requires a trusted Sites identity header and D1 binding DB with the migration in drizzle. Build it with node build.mjs after configuring a Sites Worker manifest. Keep the identity header behind authenticated hosting. Local demo orders are separate and never uploaded. Neither edition signs transfers or uses mainnet. Canceling an invoice does not reverse a payment.

The catalog, cart and report layout originated in a Pi prototype. Stellar-specific work includes USDC trustline validation, unique payment memos, persistent invoices, QR details, Horizon verification, receipt links and the proof script. AI tools assisted development and testing.

## License

Original TillBloom code is released under the [MIT License](LICENSE). Third-party dependencies retain their respective terms. See [bundled notices](web/licenses.txt).
