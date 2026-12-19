const issuer='GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'
function matchInvoice(inv,t,ops,hash,sales){
 return /^[a-f0-9]{64}$/.test(hash)&&t.hash===hash&&t.successful===true&&t.memo_type==='text'&&t.memo===inv.memo&&
 !sales.some(s=>s.hash===hash)&&ops.some(p=>p.type==='payment'&&p.transaction_successful===true&&p.transaction_hash===hash&&p.to===inv.to&&p.from!==inv.to&&p.asset_code==='USDC'&&p.asset_issuer===issuer&&p.amount===(inv.total/1000).toFixed(7))
}
function matchingHashes(records,b,sales,rejected){
 const used=new Set(sales.map(s=>s.hash))
 return [...new Set(records.filter(t=>t.successful===true&&t.memo_type==='text'&&t.memo===b.memo&&
  /^[a-f0-9]{64}$/.test(t.hash)&&!used.has(t.hash)&&!rejected.has(b.memo+t.hash)).map(t=>t.hash))]
}
if(typeof module!=='undefined')module.exports={matchInvoice,issuer,matchingHashes}
