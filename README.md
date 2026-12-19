# TillBloom • Stellar Testnet

An Indonesian coffee shop register for matching a Stellar USDC payment to a specific order. The merchant uses one browser and keeps inventory locally. The earlier Pi register supplied the catalog, cart and reporting UI. The Stellar invoice flow, memo matching and Horizon checks are new.

## Run

Serve dist over HTTPS or localhost with `python3 -m http.server 8080 -d dist`. Open http://localhost:8080. Run `node test.cjs` for offline payment checks. To refresh the bundled dependencies run `npm ci` and `npx esbuild vendor.js --bundle --minify --outfile=dist/vendor.js`.

## Test checkout

1. Select a drink under Kasir and choose Buat invoice.
2. Enter your public G address on Stellar Testnet. The receiving account needs an authorized USDC trustline with available capacity. The expected issuer is GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5.
3. Choose Buat invoice QR. The QR encodes JSON for an invoice reader. In a separate Testnet wallet create a direct payment with the exact amount, asset, destination and text memo. Never enter signing keys in TillBloom.
4. Paste the transaction hash and choose Verifikasi di Horizon. A match records a receipt, updates inventory and clears the pending invoice. Laporan lists receipts with Horizon links. A mismatch leaves the invoice open.

## Boundaries

One open invoice per browser. Local records can be edited or deleted and duplicate protection is local. Use one tab. No server ledger, mainnet support or automatic signing. Canceling an invoice only removes the local request. Use test assets only. A full merchant payment still needs to be demonstrated.
