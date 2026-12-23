# TillBloom 90-second demo script

Use Stellar Testnet only. Do not use a secret key or real funds.

## 0:00–0:15 — Problem

“Two café customers can owe exactly the same amount. A payment notification alone does not tell the register which order was paid. TillBloom gives every invoice a unique Stellar text memo.”

Show the register and select one Milk Coffee.

## 0:15–0:35 — Invoice

Create a Testnet invoice. Point out the SEP-7 QR, exact amount, test USDC issuer, recipient, and unique memo. Explain that manual entry remains available for wallets without SEP-7 support.

## 0:35–0:55 — Concurrent orders

Create a second invoice for the same amount. Show both open invoices and the reserved stock. Their totals match, but their memos differ.

## 0:55–1:15 — Settlement

Use **Try replay** for a no-wallet demonstration, or show a prepared Testnet payment. Match the original memo, then show the receipt and Horizon link. Try the different memo to show that stock does not change.

## 1:15–1:30 — Why Stellar and limits

“Stellar provides the payment rail, asset issuer identity, memo, and public Horizon record TillBloom uses to reconcile an order without signing transfers itself. This is Testnet software: the public demo is browser-local, automatic matching checks a bounded recent-transaction window, and a live authenticated two-device test is still pending.”

## Evidence to keep visible

- Repository README and test commands.
- Horizon transaction hash from the receipt.
- Open-invoice list showing two same-amount invoices with different memos.
- Reports page showing the settled sale once.
