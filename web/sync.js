let revision=0,busy=false
function applyState(s,r){
 data=s;products=data.products;sales=data.sales;revision=r
}
async function remote(body){
 const r=await fetch('/api/register',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const v=await r.json()
 if(!r.ok)throw Error(v.error||'Register unavailable')
 return v
}
async function boot(){
 if(cloud){
  try{let v=await remote();applyState(v.state,v.rev)}
  catch{$('main').innerHTML='<article>Register unavailable. <button onclick="location.reload()">Retry</button></article>';return}
 }else revision=data.rev||0
 $('#mode').textContent=cloud?'Private · Cloud sync':'Demo · This browser'
 render()
}
async function commit(action,input,local){
 if(busy)return false
 busy=true
 try{
  if(cloud){
   const v=await remote({action,version:revision,input})
   applyState(v.state,v.rev)
  }else{
   const persist=()=>{
    const old=JSON.parse(localStorage.bloomTest||'{}')
    if((old.rev||0)!==revision)throw Error('A different tab changed this order. Reload to continue.')
    const next=structuredClone(data)
    local(next)
    next.rev=revision+1
    localStorage.bloomTest=JSON.stringify(next)
    applyState(next,next.rev)
   }
   if(navigator.locks)await navigator.locks.request('tillbloom-register',persist)
   else persist()
  }
  return true
 }catch(e){alert(e.message);location.reload();return false}finally{busy=false}
}
function exportSales(){
 let rows=['utc_or_local_time,memo,units,test_USDC,transaction_hash',...sales.map(s=>[JSON.stringify(s.time),s.memo,s.count,(s.total/1000).toFixed(3),s.hash].join(','))]
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.join('\r\n')],{type:'text/csv'}));a.download='TillBloom-sales.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function stats(){
 let total=sales.reduce((n,s)=>n+s.total,0)
 return '<section><h1>Sales report</h1><button onclick="exportSales()" '+(sales.length?'':'disabled')+'>Export CSV</button></section><div class=stats>'+[['Revenue',price(total)],['Orders',sales.length],['Drinks sold',sales.reduce((n,s)=>n+s.count,0)],['Avg. order',price(sales.length?Math.round(total/sales.length):0)]].map(([k,v])=>'<div><small>'+k+'</small><h2>'+v+'</h2></div>').join('')+'</div>'
}
