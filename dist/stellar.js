const horizon='https://horizon-testnet.stellar.org'
async function read(path){
 const res=await fetch(horizon+path,{signal:AbortSignal.timeout(15000),cache:'no-store'})
 if(!res.ok)throw Error(res.status===404?'No Testnet record yet. Check the address or hash and retry.':'Horizon is unavailable.')
 return res.json()
}
function checkout(){
 if(data.pending)return showInvoice()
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
 let line=a.balances.find(b=>b.asset_code==='USDC'&&b.asset_issuer===issuer&&b.is_authorized)
 if(!line||Number(line.limit)-Number(line.balance)-Number(line.buying_liabilities)<bill().total/1000)throw Error('Check the test USDC trustline and receiving limit.')
 data.address=to;data.pending={...bill(),to,memo:'TB'+crypto.randomUUID().replaceAll('-','').slice(0,24)}
 save();d.close();render();showInvoice()
 }catch(e){msg.textContent=e.message;btn.disabled=false}
}
function showInvoice(){
 let b=data.pending
 modal('Stellar Testnet','<center><h2>'+price(b.total)+'</h2><canvas style="max-width:100%;height:auto!important"></canvas></center><small>QR contains invoice JSON. In your Testnet wallet, copy the exact recipient, amount and text memo.</small><label>Recipient<input readonly value="'+b.to+'" onclick="this.select()"></label><label>Text memo<input readonly value="'+b.memo+'" onclick="this.select()"></label><details><summary>Test USDC issuer</summary>'+issuer+'</details><label>Transaction hash<input id=tx placeholder="64 characters" autocomplete=off></label><p id=msg role=status></p><button class=primary onclick="verify(this)">Verify on Horizon</button><button style="margin-top:12px" onclick="cancelInvoice()">Cancel invoice</button>')
 qr($('canvas'),JSON.stringify({network:'Stellar Testnet',destination:b.to,amount:(b.total/1000).toFixed(3),asset:'USDC',issuer,memo_type:'text',memo:b.memo}),{width:208})
}
function cancelInvoice(){
 if(confirm('Cancel the invoice? This will not reverse a transfer.')){delete data.pending;save();d.close();render()}
}
async function verify(btn){
 const b=data.pending,h=$('#tx').value.trim().toLowerCase(),msg=$('#msg')
 if(!/^[a-f0-9]{64}$/.test(h)){msg.textContent='Enter a 64-character hexadecimal hash.';return}
 btn.disabled=true;msg.textContent='Checking payment…'
 try{
 let path='/transactions/'+h,[t,o]=await Promise.all([read(path),read(path+'/operations?limit=200')])
 if(!d.open||!btn.isConnected||b!==data.pending)return
 if(!matchInvoice(b,t,o._embedded.records,h,sales))throw Error('Payment mismatch or duplicate. Stock unchanged.')
 b.items.forEach(x=>products[x.i].stock-=x.q)
 sales.push({...b,hash:h,time:new Date(t.created_at).toLocaleString('en-US')})
 delete data.pending;cart={};save();d.close();render();receipt(sales.length-1)
 }catch(e){msg.textContent=e.message;btn.disabled=false}
}
