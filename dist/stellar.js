const horizon='https://horizon-testnet.stellar.org'
async function read(path){
 const res=await fetch(horizon+path,{signal:AbortSignal.timeout(15000),cache:'no-store'})
 if(!res.ok)throw Error(res.status===404?'Data belum ditemukan di Testnet. Cek alamat atau hash.':'Horizon sedang tidak tersedia.')
 return res.json()
}
function checkout(){
 if(data.pending)return showInvoice()
 modal('Invoice Testnet','<p>Total <b>'+price(bill().total)+'</b></p><label>Alamat publik kedai<input id=addr placeholder="G…" autocomplete=off></label><small>Hanya Stellar Testnet. Gunakan akun dengan trustline USDC uji. Jangan masukkan kunci rahasia.</small><p id=msg role=status></p><button class=primary onclick="createInvoice(this)">Buat invoice QR</button>')
 $('#addr').value=data.address||''
}
async function createInvoice(btn){
 let to=$('#addr').value.trim(),msg=$('#msg')
 if(!validKey(to)){msg.textContent='Alamat publik Stellar tidak valid.';return}
 btn.disabled=true;msg.textContent='Memeriksa akun Testnet…'
 try{
 let a=await read('/accounts/'+to)
 if(!d.open||!btn.isConnected)return
 let line=a.balances.find(b=>b.asset_code==='USDC'&&b.asset_issuer===issuer&&b.is_authorized)
 if(!line||Number(line.limit)-Number(line.balance)-Number(line.buying_liabilities)<bill().total/1000)throw Error('Trustline USDC Testnet belum aktif atau kapasitas penerimaan kurang.')
 data.address=to;data.pending={...bill(),to,memo:'TB'+crypto.randomUUID().replaceAll('-','').slice(0,24)}
 save();d.close();render();showInvoice()
 }catch(e){msg.textContent=e.message;btn.disabled=false}
}
function showInvoice(){
 let b=data.pending
 modal('Stellar Testnet','<center><h2>'+price(b.total)+'</h2><canvas style="max-width:100%;height:auto!important"></canvas></center><small>QR berisi detail invoice dalam JSON. Untuk transfer manual di Testnet, salin alamat dan memo teks persis.</small><label>Penerima<input readonly value="'+b.to+'" onclick="this.select()"></label><label>Memo teks<input readonly value="'+b.memo+'" onclick="this.select()"></label><details><summary>Penerbit USDC uji</summary>'+issuer+'</details><label>Hash transaksi<input id=tx placeholder="64 karakter" autocomplete=off></label><p id=msg role=status></p><button class=primary onclick="verify(this)">Verifikasi di Horizon</button><button style="margin-top:12px" onclick="cancelInvoice()">Batalkan invoice</button>')
 qr($('canvas'),JSON.stringify({network:'Stellar Testnet',destination:b.to,amount:(b.total/1000).toFixed(3),asset:'USDC',issuer,memo_type:'text',memo:b.memo}),{width:260})
}
function cancelInvoice(){
 if(confirm('Batalkan pencatatan? Transfer yang sudah terkirim tidak bisa dibatalkan dari sini.')){delete data.pending;save();d.close();render()}
}
async function verify(btn){
 const b=data.pending,h=$('#tx').value.trim().toLowerCase(),msg=$('#msg')
 if(!/^[a-f0-9]{64}$/.test(h)){msg.textContent='Masukkan hash 64 digit heksadesimal.';return}
 btn.disabled=true;msg.textContent='Memeriksa pembayaran…'
 try{
 let path='/transactions/'+h,[t,o]=await Promise.all([read(path),read(path+'/operations?limit=200')])
 if(!d.open||!btn.isConnected||b!==data.pending)return
 if(!matchInvoice(b,t,o._embedded.records,h,sales))throw Error('Pembayaran tidak cocok atau sudah dicatat. Stok tetap.')
 b.items.forEach(x=>products[x.i].stock-=x.q)
 sales.push({...b,hash:h,time:new Date(t.created_at).toLocaleString('id-ID')})
 delete data.pending;cart={};save();d.close();render();receipt(sales.length-1)
 }catch(e){msg.textContent=e.message;btn.disabled=false}
}
