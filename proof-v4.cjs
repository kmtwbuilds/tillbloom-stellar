const assert = require('node:assert/strict')
const {execFileSync} = require('node:child_process')
const {Networks, Transaction, Keypair} = require('@stellar/stellar-sdk')
const {matchInvoice, issuer} = require('./web/check.js')
const hash = '9949f16d33bafa7aefdac4729d613cd31b399a0d1030f9fe7ac23c91bd665b38'
const invoice = {to:'GBQ5URO5RRS47SPOHTSYYUHRDHCBI3S46XG64C53KVF6MRXROXAN6GU4',memo:'TB42f5c5a9e87d4e2592c46263',total:1500}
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
