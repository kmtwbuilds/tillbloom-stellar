const {issuer,matchInvoice}=require('./web/check.js'),assert=require('node:assert/strict')
const hash='1'.repeat(64),i={memo:'TB1',total:1500,to:'shop'},t={hash,memo_type:'text',memo:i.memo,successful:true},p={transaction_hash:hash,transaction_successful:true,type:'payment',to:'shop',from:'buyer',asset_code:'USDC',asset_issuer:issuer,amount:'1.5000000'}
const ok=(a={},b={},s=[])=>matchInvoice(i,{...t,...a},[{...p,...b}],hash,s)
assert(ok())
for(let x of [{amount:'1.4999999'},{to:'other'},{asset_issuer:'fake'},{asset_code:'USD'},{from:'shop'},{transaction_successful:false},{transaction_hash:'wrong'},{type:'other'}])assert(!ok({},x))
for(let x of [{successful:false},{memo:'other'},{memo_type:'id'},{hash:'other'}])assert(!ok(x))
assert(!ok({},{},[{hash}]))
console.log('14 checks passed')
const {matchingHashes}=require('./web/check.js')
const second='2'.repeat(64),newer={...t,hash:second}
assert.deepEqual(matchingHashes([newer,t,t],i,[],new Set()),[second,hash])
assert.deepEqual(matchingHashes([newer,t],i,[],new Set([i.memo+second])),[hash])
assert.deepEqual(matchingHashes([newer,t],i,[{hash}],new Set()),[second])
assert.deepEqual(matchingHashes([{...t,hash:'invalid'},{...t,memo:'other'}],i,[],new Set()),[])
console.log('4 transaction selection checks passed')

const {sep7PayUri,matchingCandidates,normalizeState,reservedStock}=require('./web/check.js')
const uri=new URL(sep7PayUri({to:'G'+'A'.repeat(55),total:1500,memo:'TB'+'a'.repeat(24)}))
assert.equal(uri.protocol,'web+stellar:')
assert.equal(uri.pathname,'pay')
assert.equal(uri.searchParams.get('amount'),'1.500')
assert.equal(uri.searchParams.get('asset_code'),'USDC')
assert.equal(uri.searchParams.get('asset_issuer'),issuer)
assert.equal(uri.searchParams.get('memo_type'),'MEMO_TEXT')
assert.equal(uri.searchParams.get('network_passphrase'),'Test SDF Network ; September 2015')
console.log('7 SEP-7 checks passed')

const invA={memo:'TB'+'a'.repeat(24),total:1500,to:'shop'}
const invB={memo:'TB'+'b'.repeat(24),total:1500,to:'shop'}
const hashA='a'.repeat(64),hashB='b'.repeat(64)
const txA={hash:hashA,memo_type:'text',memo:invA.memo,successful:true}
const txB={hash:hashB,memo_type:'text',memo:invB.memo,successful:true}
const payA={transaction_hash:hashA,transaction_successful:true,type:'payment',to:'shop',from:'buyer',asset_code:'USDC',asset_issuer:issuer,amount:'1.5000000'}
const payB={...payA,transaction_hash:hashB}
assert(matchInvoice(invA,txA,[payA],hashA,[]))
assert(matchInvoice(invB,txB,[payB],hashB,[]))
assert(!matchInvoice(invA,txB,[payB],hashB,[]))
assert.deepEqual(matchingCandidates([txB,txA,txA],[invA,invB],[],new Set()),[{memo:invB.memo,hash:hashB},{memo:invA.memo,hash:hashA}])
assert(!matchInvoice(invA,txA,[payA,payA],hashA,[]))
assert(!matchInvoice(invA,txA,[payA],hashA,[{hash:'c'.repeat(64),memo:invA.memo}]))
console.log('6 concurrent-invoice checks passed')

const legacy=normalizeState({products:[{stock:3}],sales:[],pending:{memo:invA.memo,items:[{i:0,q:2}]}})
assert.equal(legacy.pending,undefined)
assert.equal(legacy.pendingInvoices.length,1)
assert.equal(reservedStock(legacy).get(0),2)
console.log('3 migration/reservation checks passed')
