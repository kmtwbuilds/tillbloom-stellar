import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(read('drizzle/0001_registers.sql','utf8'))
const DB={prepare(sql){const statement=db.prepare(sql);return {bind(...args){return {first:()=>statement.get(...args),run:()=>({meta:statement.run(...args)})}}}}}
const code='const assets={},initial='+read('web/menu.json','utf8')+';\n'+read('web/check.js','utf8')+'\n'+read('worker.mjs','utf8')
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))
const origin='https://register.example'
async function call(user,action,version,input){
 const headers={origin,'content-type':'application/json'}
 if(user)headers['oai-authenticated-user-id']=user
 return worker.fetch(new Request(origin+'/api/register',{headers,method:action?'POST':'GET',body:action?JSON.stringify({action,version,input}):undefined}),{DB})
}
assert.equal((await call()).status,401)
let order={total:1500,to:'G'+'A'.repeat(55),memo:'TB'+'b'.repeat(24),items:[{i:0,q:1}]}
assert.equal((await call('a','open',0,{...order,total:0})).status,422)
assert.equal((await call('a','open',0,{...order,items:[{i:0,q:19}]})).status,422)
assert.equal((await call('a','open',0,order)).status,200)
assert.equal((await call('a','open',0,order)).status,409)
assert.equal((await (await call('b')).json()).state.pending,undefined)
const hash='2'.repeat(64),pay={hash,memo:order.memo}
let amount='1.4000000'
globalThis.fetch=async url=>Response.json(url.endsWith(hash)?{hash,memo_type:'text',memo:order.memo,successful:true,created_at:new Date().toISOString()}:{_embedded:{records:[{transaction_hash:hash,transaction_successful:true,type:'payment',from:'payer',to:order.to,amount,asset_code:'USDC',asset_issuer:'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5'}]}})
assert.equal((await call('a','pay',1,pay)).status,422)
amount='1.5000000'
let responses=await Promise.all([call('a','pay',1,pay),call('a','pay',1,pay)])
assert.deepEqual(responses.map(x=>x.status).sort(),[200,409])
let {state}=await (await call('a')).json()
assert.equal(state.sales.length,1)
assert.equal(state.products[0].stock,17)
assert.equal(state.pending,undefined)
console.log('11 register checks passed')
const poll=async n=>worker.fetch(new Request(origin+'/api/register?since='+n,{headers:{'oai-authenticated-user-id':'a'}}),{DB})
assert.equal((await poll(2)).status,204)
assert.equal((await (await poll(1)).json()).rev,2)
assert.equal((await (await poll(0)).json()).state.products[0].stock,17)
console.log('3 sync checks passed')
