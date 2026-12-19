const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const {Networks, Transaction, Keypair} = require('@stellar/stellar-sdk')
const {matchInvoice, issuer} = require('./dist/check.js')
const hash = 'b64c50f3321787e1b60c6c47c292d98c0b33210320d867544598d382474f1b12'
const invoice = {to:'GC52CLS3TLHW25SDIZM566B2LM5D6ZMW5QR2PEAWSGRKHVZ7VXCBS3FC',memo:'TB94ab9c38f7c64e5ab5513f69',total:1500}
const read = suffix => JSON.parse(execFileSync('curl',['-fsS','--max-time','45','https://horizon-testnet.stellar.org/transactions/'+hash+suffix]))
const t = read('')
const ops = read('/operations?limit=200')._embedded.records
assert(matchInvoice(invoice,t,ops,hash,[]))
const tx = new Transaction(t.envelope_xdr,Networks.TESTNET)
assert.equal(Buffer.from(tx.hash()).toString('hex'), hash)
assert.equal(Buffer.from(tx.memo.value).toString(), invoice.memo)
assert.equal(tx.operations.length,1)
const op = tx.operations[0]
assert.equal(op.type,'payment')
assert.equal(op.destination,invoice.to)
assert.equal(op.amount,'1.5000000')
assert.equal(op.asset.code,'USDC')
assert.equal(op.asset.issuer,issuer)
assert(Keypair.fromPublicKey(tx.source).verify(tx.hash(),Buffer.from(t.signatures[0],'base64')))
console.log('Verified Testnet payment', hash, t.ledger, t.created_at)
