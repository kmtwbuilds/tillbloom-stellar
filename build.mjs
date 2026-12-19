import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir,cpSync as cp} from 'node:fs'
const files=['index.html','check.js','stellar.js','vendor.js','licenses.txt','sync.js']
const assets=Object.fromEntries(files.map(f=>[f,read('web/'+f,'utf8')]))
assets['index.html']=assets['index.html'].replace('const cloud=false','const cloud=true')
const initial=JSON.parse(read('web/menu.json','utf8'))
mkdir('dist/server',{recursive:true})
cp('.openai/hosting.json','dist/.openai/hosting.json')
cp('drizzle','dist/drizzle',{recursive:true})
write('dist/server/index.js','const assets='+JSON.stringify(assets)+',initial='+JSON.stringify(initial)+';\n'+assets['check.js']+'\n'+read('worker.mjs','utf8'))
