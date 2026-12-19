const {issuer,matchInvoice}=require('./dist/check.js'),assert=require('node:assert/strict')
const hash='1'.repeat(64),i={memo:'TB1',total:1500,to:'shop'},t={hash,memo_type:'text',memo:i.memo,successful:true},p={transaction_hash:hash,transaction_successful:true,type:'payment',to:'shop',from:'buyer',asset_code:'USDC',asset_issuer:issuer,amount:'1.5000000'}
const ok=(a={},b={},s=[])=>matchInvoice(i,{...t,...a},[{...p,...b}],hash,s)
assert(ok())
for(let x of [{amount:'1.4999999'},{to:'other'},{asset_issuer:'fake'},{asset_code:'USD'},{from:'shop'},{transaction_successful:false},{transaction_hash:'wrong'},{type:'other'}])assert(!ok({},x))
for(let x of [{successful:false},{memo:'other'},{memo_type:'id'},{hash:'other'}])assert(!ok(x))
assert(!ok({},{},[{hash}]))
console.log('14 checks passed')
