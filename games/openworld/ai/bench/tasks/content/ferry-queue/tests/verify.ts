// Native checks for bounded data submissions. No code from the submission is executed.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { buildSandbox, RuleLibrary } from '@openworld/engine'
import { BASE_RULES, SKILL_BY_ID, buildOntology, affinityOf, TAG_AFFINITY } from '@openworld-game/content'
import { setSkill, cast, castLeft } from '@openworld/modules'

const [card, file, logs] = process.argv.slice(2)
const c = JSON.parse(fs.readFileSync(card,'utf8'))
const actor = {key:'actor',type:'actor/person/player',x:5,y:5,props:{hp:30,maxHp:100,hunger:10,maxHunger:100}}
const world = (items, onto=buildOntology()) => buildSandbox({
  terrain:Array.from({length:13},()=>Array(13).fill('grass')),
  entities:[structuredClone(actor),...items],event:{}
},onto,new RuleLibrary(BASE_RULES))
const integer=(n,min,max)=>assert(Number.isInteger(n)&&n>=min&&n<=max)
function keys(obj, fields) {
  assert(obj && typeof obj==='object' && !Array.isArray(obj))
  assert.deepEqual(Object.keys(obj).sort(),fields.split(' ').sort())
}
function dot(x,y){return x.reduce((s,n,i)=>s+n*y[i],0)}
function craft(input) {
  const potion=c.kind==='alchemy'
  assert(Array.isArray(input) && input.length===c.orders.length)
  const used=c.stock.map(()=>0)
  for(const [i,row] of input.entries()){
    const order=c.orders[i]
    keys(row,potion?'needs heal':'needs station')
    assert(Array.isArray(row.needs)&&row.needs.length===used.length)
    row.needs.forEach((n,k)=>{integer(n,0,order.max);used[k]+=n})
    assert.equal(row.needs.reduce((a,b)=>a+b),order.units)
    assert(row.needs.filter(n=>n>0).length>=2)
    assert(row.needs[order.required]>=1)
    const potency=dot(row.needs,c.weight)
    assert(potency>=order.floor&&potency<=order.cap)
    if(potion) assert.equal(row.heal,potency)
    else assert.equal(row.station,order.place)
    const station=potion?'cauldron':row.station
    const needs=row.needs.map((count,k)=>({type:'item/material/'+c.goods[k],count})).filter(n=>n.count)
    const type=potion?'item/potion/commission':'item/misc/commission'
    const recipe={id:'commission/item',name:{en:'Commission',zh:'委托'},station,needs,make:{type},count:1}
    for(const mode of ['correct','short','wrong']){
      const onto=buildOntology()
      onto.types[type]={id:type,name:{en:c.names[i],zh:c.zh[i]},tags:potion?['drinkable','magical']:[],props:potion?{heal:row.heal,value:potency}:{value:potency}}
      const available=needs.map((item,k)=>item.count-Number(mode==='short'&&k===0))
      const bench={key:'bench',type:'fixture/furniture/table',x:5,y:4,tags:['station:'+(mode==='wrong'?'other':station)]}
      const eng=world([bench,...needs.flatMap((item,k)=>Array.from({length:available[k]},(_,j)=>({
        key:'g'+k+'-'+j,type:item.type,x:5,y:5,inside:'actor'
      })))],onto)
      eng.recipes.set(recipe.id,recipe)
      eng.controls.craft(recipe,'bench')
      const ok=mode==='correct'
      assert.equal(eng.controls.count(type),Number(ok))
      for(const [k,n] of needs.entries()) assert.equal(eng.controls.count(n.type),ok?0:available[k])
      if(ok&&potion){
        const w=eng.world, hp=w.num(w.player,'hp')
        eng.controls.sync()
        eng.controls.run(eng.controls.plan('self'),true)
        assert.equal(w.num(w.player,'hp')-hp,potency+1)
        assert.equal(eng.controls.count(type),0)
      }
    }
  }
  assert(used.every((n,i)=>n<=c.stock[i]))
}

function monster(data, spec=c){
  keys(data,'tags element')
  assert(Array.isArray(data.tags)&&data.tags.length===spec.tags&&new Set(data.tags).size===data.tags.length)
  assert(data.tags.every(t=>typeof t==='string'&&Object.hasOwn(TAG_AFFINITY,t)))
  assert(spec.allowed.includes(data.element))
  const kind='actor/creature/commission'
  const onto=buildOntology()
  onto.types[kind]={id:kind,tags:['creature','elemental-affinity',...data.tags],
    props:{hp:200,maxHp:200,def:0,element:data.element},name:{en:'Visitor',zh:'来客'}}
  const res=affinityOf(onto.types,kind)
  Object.assign(onto.types[kind].props,res)
  // Measure the derived resistance profile without secondary trait reactions.
  onto.types[kind].tags=['creature','elemental-affinity']
  delete onto.types[kind].props.element
  for(const [element,amount] of Object.entries(spec.damage)){
    const eng=world([{key:'foe',type:kind,x:6,y:5}],onto)
    const w=eng.world
    eng.queue({kind:'impulse/strike',host:{e:'foe'},roles:{actor:{e:'actor'}},
      params:{power:20,edge:'blunt',element},cause:'actor',origin:'player'})
    eng.tick()
    assert.equal(200-w.num(w.get('foe'),'hp'),amount)
  }
}

function skills(data){
  assert(Array.isArray(data)&&data.length===c.rounds.length)
  let cost=0
  for(const [i,a] of data.entries()){
    keys(a,'kind range cooldown')
    assert(['pierce','nova','arc'].includes(a.kind))
    integer(a.range,1,a.kind==='arc'?1:5)
    integer(a.cooldown,10+3*a.range,c.rounds[i].ready)
    cost+=a.range*({pierce:2,nova:4,arc:3}[a.kind])
    const targets=c.rounds[i].tiles.map(([x,y],j)=>({key:'f'+j,type:'actor/creature/undead/skeleton',
      x:5+x,y:5+y,props:{hp:300,maxHp:300,def:0}}))
    const eng=world(targets),w=eng.world,p=w.player
    const id='commission',def={...SKILL_BY_ID['flame-slash'],id,active:{...a,power:1.2,element:'fire'}}
    p.facing='right'
    eng.skills.set(id,def)
    eng.author(()=>{w.setProp(p,'profession',def.profession);w.setProp(p,'path',[def.path].flat()[0]);w.addTag(p,'skill:'+id)})
    assert(setSkill(eng,0,id)&&cast(eng,0))
    assert.equal(castLeft(eng,p,id),a.cooldown)
    assert(!cast(eng,0))
    const hit=targets.map(t=>w.num(w.get(t.key),'hp')<300)
    assert.deepEqual(hit,c.rounds[i].hit)
  }
  assert(cost<=c.budget)
}

function fantasy(data){
  keys(data,'choice sequence')
  assert.equal(data.choice,c.reason)
  assert(Array.isArray(data.sequence)&&data.sequence.length===c.targets.length)
  assert.equal(new Set(data.sequence).size,data.sequence.length)
  let cost=0
  for(const [i,el] of data.sequence.entries()){
    assert(typeof el==='string'&&Object.hasOwn(c.prices,el))
    cost+=c.prices[el]
    monster({tags:[c.targets[i]],element:'neutral'},{tags:1,allowed:['neutral'],damage:{[el]:30}})
  }
  assert(cost<=c.coins)
}

function dialogue(data){
  assert(Array.isArray(data)&&data.length===c.rows.length)
  let balance=c.start
  for(const [i,row] of data.entries()){
    keys(row,'action balance')
    const event=c.rows[i]
    assert.equal(row.action,event.cost>balance?'defer':event.action)
    if(row.action!=='defer') balance-=event.cost
    assert.equal(row.balance,balance)
  }
}
let reward=0
try{
  const stat=fs.lstatSync(file)
  assert(stat.isFile()&&stat.size<=8192)
  const data=JSON.parse(fs.readFileSync(file,'utf8'))
  const run={craft,alchemy:craft,monster,skills,fantasy,npc:dialogue}[c.kind]
  run(data)
  reward=1
}catch(e){
  if(!(e instanceof assert.AssertionError || e instanceof SyntaxError || e?.code==='ENOENT')) throw e
}
fs.mkdirSync(logs,{recursive:true})
fs.writeFileSync(logs+'/reward.json',JSON.stringify({reward})+'\n')
fs.writeFileSync(logs+'/reward.txt',reward+'\n')
