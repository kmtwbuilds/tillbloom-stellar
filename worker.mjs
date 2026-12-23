// Bundled alongside check.js by build.mjs. Identity is supplied by Sites.
const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}})
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max
async function lookup(path){
 const res=await fetch('https://horizon-testnet.stellar.org'+path,{signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error('Horizon unavailable')
 return res.json()
}
function validProduct(x){
 return x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=36&&integer(x.stock,0,99999)&&integer(x.price,1,99999000)&&integer(x.type||1,1,2)
}
async function handle(req,env){
 const path=new URL(req.url).pathname
 if(path!='/api/register'){
  const key=path==='/'?'index.html':path.slice(1)
  if(!Object.hasOwn(assets,key))return new Response('Missing',{status:404})
  return new Response(assets[key],{headers:{'Content-Type':(key.endsWith('.js')?'text/javascript':key.endsWith('.html')?'text/html':'text/plain')+'; charset=utf-8','Cache-Control':'no-store'}})
 }
 const user=req.headers.get('oai-authenticated-user-id')
 if(!user)return reply({error:'Sign in to use the register.'},401)
 const db=env.DB
 const row=await db.prepare('SELECT revision,payload FROM registers WHERE owner=?').bind(user).first()
 if(req.method==='GET'&&new URL(req.url).searchParams.get('since')===String(row?.revision||0))
  return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}})
 const state=normalizeState(row?JSON.parse(row.payload):structuredClone(initial))
 const rev=row?.revision||0
 if(req.method==='GET')return reply({state,rev})
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return reply({},403)
 const {action,version,input}=await req.json()
 const conflict=()=>reply({error:'Register changed on another device. Reload before retrying.'},409)
 if(rev!==version)return conflict()
 const bad=()=>reply({error:'Check the order, amount and invoice details.'},422)
 if(action==='edit'&&!pendingInvoices(state).length){
  if(!integer(input.i,0,Math.min(state.products.length,199))||!validProduct(input.product))return bad()
  const {name,price,stock,type}=input.product
  state.products[input.i]={name,price,stock,type:type===1?1:2}
 }else if(action==='open'){
  if(!/^G[A-Z2-7]{55}$/.test(input.to)||!/^TB[a-f0-9]{24}$/.test(input.memo)||pendingInvoices(state).some(x=>x.memo===input.memo)||state.sales.some(x=>x.memo===input.memo)||!Array.isArray(input.items)||!input.items.length)return bad()
  const items=[],used=new Set(),reserved=reservedStock(state)
  let total=0,count=0
  for(const {i,q} of input.items){
   const p=state.products[i]
   if(!integer(i,0,state.products.length-1)||used.has(i)||!integer(q,1,p.stock-(reserved.get(i)||0)))return bad()
   used.add(i);items.push({...p,i,q});total+=q*p.price;count+=q
  }
  if(total!==input.total||!Number.isSafeInteger(total)||total>999999999999)return bad()
  state.address=input.to
  pendingInvoices(state).push({items,total,count,to:input.to,memo:input.memo})
 }else if(action==='cancel'&&pendingInvoices(state).some(x=>x.memo===input.memo)){
  state.pendingInvoices=pendingInvoices(state).filter(x=>x.memo!==input.memo)
 }else if(action==='pay'&&pendingInvoices(state).some(x=>x.memo===input.memo)){
  const invoice=pendingInvoices(state).find(x=>x.memo===input.memo)
  const h=input.hash
  if(!/^[a-f0-9]{64}$/.test(h))return bad()
  const url='/transactions/'+h
  const [t,ops]=await Promise.all([lookup(url),lookup(url+'/operations?limit=200')])
  if(!matchInvoice(invoice,t,ops._embedded.records,h,state.sales))return bad()
  for(const x of invoice.items)state.products[x.i].stock-=x.q
  state.sales.push({...invoice,hash:h,time:t.created_at})
  state.pendingInvoices=pendingInvoices(state).filter(x=>x.memo!==invoice.memo)
 }else return bad()
 const payload=JSON.stringify(state)
 if(new TextEncoder().encode(payload).length>1800000)return reply({error:'Demo storage limit reached. Export records before continuing.'},413)
 const result=rev?await db.prepare('UPDATE registers SET payload=?, revision=revision+1 WHERE owner=? AND revision=?').bind(payload,user,rev).run():await db.prepare('INSERT OR IGNORE INTO registers(owner,revision,payload) VALUES(?,1,?)').bind(user,payload).run()
 return result.meta.changes===1?reply({state,rev:rev+1}):conflict()
}
export default {async fetch(req,env){try{return await handle(req,env)}catch{return reply({error:'Verification or storage unavailable. Reload to check the latest state.'},503)}}}
