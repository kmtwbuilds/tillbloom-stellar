const horizon='https://horizon-testnet.stellar.org'
async function read(path){
 const res=await fetch(horizon+path,{signal:AbortSignal.timeout(15000),cache:'no-store'})
 if(!res.ok)throw Error(res.status===404?'No Testnet record yet. Check the address or hash and retry.':res.status===429?'Horizon rate limit reached. Retrying automatically.':'Horizon is unavailable. Retrying automatically.')
 try{return await res.json()}catch{throw Error('Horizon returned unreadable data. Retrying automatically.')}
}
function checkout(){
 modal('Testnet invoice','<p>Total <b>'+price(bill().total)+'</b></p><label>Merchant public address<input id=addr placeholder="G…" autocomplete=off></label><small>Stellar Testnet only. Use a receiving account with a test USDC trustline. Never enter a secret key.</small><p id=msg role=status></p><button class=primary onclick="createInvoice(this)">Create QR invoice</button>')
 $('#addr').value=data.address||''
}
async function createInvoice(btn){
 let to=$('#addr').value.trim(),msg=$('#msg')
 if(!validKey(to)){msg.textContent='Invalid Stellar public address.';return}
 btn.disabled=true;msg.textContent='Checking Testnet account…'
 try{
 let a=await read('/accounts/'+to)
 if(!d.open||!btn.isConnected)return
 let line=a.balances.find(b=>b.asset_code==='USDC'&&b.asset_issuer===issuer&&b.is_authorized!==false)
 if(!line||Number(line.limit||0)-Number(line.balance||0)-Number(line.buying_liabilities||0)<bill().total/1000)throw Error('Check the test USDC trustline and receiving limit.')
 const pending={...bill(),to,memo:'TB'+crypto.randomUUID().replaceAll('-','').slice(0,24)}
 if(!Number.isSafeInteger(pending.total)||pending.total>999999999999)throw Error('Split this order into smaller invoices.')
 if(pendingInvoices(data).some(x=>x.memo===pending.memo))throw Error('Invoice memo collision. Create the invoice again.')
 if(!await commit('open',pending,s=>{s.address=to;pendingInvoices(s).push(pending)}))return
 cart={};d.close();render();showInvoice(pending.memo)
 }catch(e){msg.textContent=e.message;btn.disabled=false}
}
function invoiceByMemo(memo){return pendingInvoices(data).find(x=>x.memo===memo)}
function showInvoice(memo){
 let b=invoiceByMemo(memo)||pendingInvoices(data)[0]
 if(!b)return
 const uri=sep7PayUri(b)
 modal('Stellar Testnet','<center><h2>'+price(b.total)+'</h2><canvas style="max-width:100%;height:auto!important"></canvas></center><small>SEP-7 payment QR for Stellar Testnet. If your wallet does not support SEP-7, copy the exact recipient, amount and text memo below.</small><label>SEP-7 payment URI<input readonly value="'+uri+'" onclick="this.select()"></label><label>Recipient<input readonly value="'+b.to+'" onclick="this.select()"></label><label>Text memo<input readonly value="'+b.memo+'" onclick="this.select()"></label><details><summary>Test USDC issuer</summary>'+issuer+'</details><p id=msg role=status>Automatic matching is on.</p><details><summary>Check a hash manually</summary><label>Transaction hash<input id=tx placeholder="64 characters" autocomplete=off></label><button class=primary onclick="checkPayment(\''+b.memo+'\',true)">Verify on Horizon</button></details><button style="margin-top:12px" onclick="cancelInvoice(\''+b.memo+'\')">Cancel invoice</button>')
 qr($('canvas'),uri,{width:208});watch()
}
async function cancelInvoice(memo){
 if(confirm('Cancel the invoice? This will not reverse a transfer.')){if(await commit('cancel',{memo},s=>{s.pendingInvoices=pendingInvoices(s).filter(x=>x.memo!==memo)})){d.close();render()}}
}
let checking=false
const rejected=new Set()
async function settle(b,h,t,ops){
 if(!invoiceByMemo(b.memo)||!matchInvoice(b,t,ops,h,sales))return false
 const sale={...b,hash:h,time:t.created_at}
 if(!await commit('pay',{memo:b.memo,hash:h},s=>{
  for(const x of b.items)s.products[x.i].stock-=x.q
  s.sales.push(sale);s.pendingInvoices=pendingInvoices(s).filter(x=>x.memo!==b.memo)
 }))return false
 if(d.open)d.close();render();receipt(sales.findIndex(s=>s.hash===h))
 return true
}
async function checkPayment(memo,manual=false){
 const invoices=memo?[invoiceByMemo(memo)].filter(Boolean):pendingInvoices(data)
 if(!invoices.length||busy||checking)return
 const status=$('#msg')||$('#pendingStatus')
 const say=s=>{if(status)status.textContent=s}
 let manualHash=manual?$('#tx').value.trim().toLowerCase():''
 if(manual&&!/^[a-f0-9]{64}$/.test(manualHash)){say('Enter a 64-character hexadecimal hash.');return}
 checking=true
 try{
  say('Checking Horizon…')
  let candidates
  if(manual)candidates=[{memo:invoices[0].memo,hash:manualHash}]
  else{
   const recipients=[...new Set(invoices.map(x=>x.to))]
   candidates=[]
   for(const to of recipients){
    const list=await read('/accounts/'+to+'/transactions?order=desc&limit=30')
    candidates.push(...matchingCandidates(list._embedded.records,invoices.filter(x=>x.to===to),sales,rejected))
   }
   if(!candidates.length){say('Watching for payment · every 12 seconds');return}
  }
  let retry=false
  for(const candidate of candidates.slice(0,8)){
   const b=invoiceByMemo(candidate.memo)
   if(!b)continue
   const path='/transactions/'+candidate.hash
   try{
    const [t,o]=await Promise.all([read(path),read(path+'/operations?limit=200')])
    if(!invoiceByMemo(b.memo))continue
    if(matchInvoice(b,t,o._embedded.records,candidate.hash,sales)){
     await settle(b,candidate.hash,t,o._embedded.records)
     return
    }
    if(t.hash===candidate.hash&&o._embedded.records.length)rejected.add(b.memo+candidate.hash)
   }catch{retry=true}
  }
  say(retry?'Network delay. Retrying automatically.':'No matching payment. Stock unchanged.')
 }catch(e){say(e.message||'Could not verify. Retrying automatically.')}finally{checking=false}
}
function watch(){
 if(!document.hidden&&data&&pendingInvoices(data).length)checkPayment()
}
setInterval(watch,12000)
document.addEventListener('visibilitychange',watch)
window.addEventListener('online',watch)
function replay(){
 modal('Replay a test sale','<p>One Milk Coffee · 1.50 test USDC</p><p>Two orders can cost the same. Match the memo to identify the payment.</p><small>Recorded Stellar Testnet data · no wallet needed. This replay leaves your register unchanged.</small><p id=result role=status></p><button class=primary onclick="play(false)">Try a different memo</button><button class=primary onclick="play(true)">Match the original memo</button>')
}
function play(ok){
 let {invoice,t,ops}=sample
 const found=matchInvoice({...invoice,memo:ok?invoice.memo:'different'},t,ops,t.hash,[])
 $('#result').innerHTML=found?'<b>Matched · 1.50 USDC</b><br>Sample stock 18 → 17<br><small>'+invoice.memo+'</small><p><a target="_blank" rel="noopener" href="'+horizon+'/transactions/'+t.hash+'">View recorded payment</a></p>':'Memo mismatch. Sample stock stays at 18.'
}

const sample={"invoice": {"to": "GC52CLS3TLHW25SDIZM566B2LM5D6ZMW5QR2PEAWSGRKHVZ7VXCBS3FC", "total": 1500, "memo": "TB94ab9c38f7c64e5ab5513f69"}, "t": {"hash": "b64c50f3321787e1b60c6c47c292d98c0b33210320d867544598d382474f1b12", "successful": true, "memo": "TB94ab9c38f7c64e5ab5513f69", "memo_type": "text"}, "ops": [{"transaction_hash": "b64c50f3321787e1b60c6c47c292d98c0b33210320d867544598d382474f1b12", "transaction_successful": true, "from": "GBFNA7LGM5AE5OMKRZXRMMKYVAACTG56W3BGBE2T4JQOXYFJBGLTMVWU", "to": "GC52CLS3TLHW25SDIZM566B2LM5D6ZMW5QR2PEAWSGRKHVZ7VXCBS3FC", "type": "payment", "amount": "1.5000000", "asset_code": "USDC", "asset_issuer": "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5"}]}
