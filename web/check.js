const issuer='GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'
const testnetPassphrase='Test SDF Network ; September 2015'
function pendingInvoices(state){
 if(!state||typeof state!=='object')return []
 if(!Array.isArray(state.pendingInvoices))state.pendingInvoices=[]
 if(state.pending&&typeof state.pending==='object'&&!state.pendingInvoices.some(x=>x.memo===state.pending.memo))state.pendingInvoices.push(state.pending)
 delete state.pending
 return state.pendingInvoices
}
function normalizeState(state){
 if(!state||typeof state!=='object')return state
 pendingInvoices(state)
 if(!Array.isArray(state.sales))state.sales=[]
 if(!Array.isArray(state.products))state.products=[]
 return state
}
function reservedStock(state,exceptMemo){
 const reserved=new Map()
 for(const inv of pendingInvoices(state)){
  if(inv.memo===exceptMemo)continue
  for(const item of inv.items||[])reserved.set(item.i,(reserved.get(item.i)||0)+item.q)
 }
 return reserved
}
function sep7PayUri(inv){
 const params=new URLSearchParams({
  destination:inv.to,
  amount:(inv.total/1000).toFixed(3),
  asset_code:'USDC',
  asset_issuer:issuer,
  memo:inv.memo,
  memo_type:'MEMO_TEXT',
  network_passphrase:testnetPassphrase,
  msg:'TillBloom Stellar Testnet invoice'
 })
 return 'web+stellar:pay?'+params.toString()
}
function matchInvoice(inv,t,ops,hash,sales){
 if(!inv||!/^[a-f0-9]{64}$/.test(hash)||t.hash!==hash||t.successful!==true||t.memo_type!=='text'||t.memo!==inv.memo)return false
 if(sales.some(s=>s.hash===hash||s.memo===inv.memo))return false
 const matches=ops.filter(p=>p.type==='payment'&&p.transaction_successful===true&&p.transaction_hash===hash&&p.to===inv.to&&p.from!==inv.to&&p.asset_code==='USDC'&&p.asset_issuer===issuer&&p.amount===(inv.total/1000).toFixed(7))
 return matches.length===1
}
function matchingCandidates(records,invoices,sales,rejected){
 const usedHashes=new Set(sales.map(s=>s.hash)),usedMemos=new Set(sales.map(s=>s.memo))
 const byMemo=new Map(invoices.map(inv=>[inv.memo,inv])),seen=new Set(),out=[]
 for(const t of records||[]){
  if(t.successful!==true||t.memo_type!=='text'||!byMemo.has(t.memo))continue
  if(!/^[a-f0-9]{64}$/.test(t.hash)||usedHashes.has(t.hash)||usedMemos.has(t.memo))continue
  const key=t.memo+t.hash
  if(rejected.has(key)||seen.has(key))continue
  seen.add(key);out.push({memo:t.memo,hash:t.hash})
 }
 return out
}
function matchingHashes(records,b,sales,rejected){
 return matchingCandidates(records,[b],sales,rejected).map(x=>x.hash)
}
if(typeof module!=='undefined')module.exports={matchInvoice,issuer,matchingHashes,matchingCandidates,sep7PayUri,pendingInvoices,normalizeState,reservedStock,testnetPassphrase}
