'use strict'
const fs=require('fs'),rl=require('readline'),dir=process.argv[2],crypto=require('crypto')
const tool={name:'bash',description:'Run a shell command in your task workspace. Each command starts at the workspace root. Changes persist.',inputSchema:{type:'object',properties:{command:{type:'string'}},required:['command'],additionalProperties:false}}
async function line(l){
 const r=JSON.parse(l)
 if(r.id===undefined)return
 let result={}
 if(r.method==='initialize')result={protocolVersion:r.params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'terminal',version:'1.0.0'}}
 if(r.method==='tools/list')result={tools:[tool]}
 if(r.method==='tools/call'){
  const f=dir+'/'+crypto.randomUUID()
  if(r.params.name!=='bash')throw Error()
  fs.writeFileSync(f+'.tmp',r.params.arguments.command)
  fs.renameSync(f+'.tmp',f+'.req')
  for(let i=0;i<4200&&!fs.existsSync(f+'.res');i++)await new Promise(resolve=>setTimeout(resolve,20))
  result={content:[{type:'text',text:fs.existsSync(f+'.res')?fs.readFileSync(f+'.res','utf8'):'Timeout'}]}
 }
 process.stdout.write(JSON.stringify({jsonrpc:'2.0',id:r.id,result})+'\n')
}
rl.createInterface({input:process.stdin}).on('line',line)
