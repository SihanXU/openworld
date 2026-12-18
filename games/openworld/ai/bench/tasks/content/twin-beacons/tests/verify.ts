// Native game probes for the second edition. Run from the root of the pinned game after the agent stops.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { RuleLibrary, buildSandbox, trialWorkshopPackage, registerWorkshopPackage, runWorkshopUse, workshopChannelState, Game, restoreLibrary, restoreWorkshopPackages } from '@openworld/engine'
import { cast, setSkill, combatStrike, castLeft } from '@openworld/modules'
import { BASE_RULES, STORY_RULES, buildOntology, SKILL_BY_ID, affinityOf, TAG_AFFINITY } from '@openworld-game/content'

function check(ok, message='Outcome outside the published contract'){
  if (!ok) throw new assert.AssertionError({message})
}

const rules = [...BASE_RULES, ...STORY_RULES]
function arena() {
  return buildSandbox({terrain: Array.from({length:7},()=>Array(14).fill('grass')), entities:[
    {key:'actor',type:'actor/person/player',x:2,y:3,props:{hp:100,maxHp:100,hunger:100,maxHunger:100}},
    {key:'focus',type:'item/valuable/amulet',x:2,y:3,inside:'actor'},
    {key:'foe',type:'actor/creature/undead/skeleton',x:4,y:3,props:{hp:100,maxHp:100}},
  ],event:{}},buildOntology(),new RuleLibrary(rules))
}
function reload(e) {
  const w=e.world, map=structuredClone(w.state.maps.sandbox)
  const index={name:'trial', version:'1',seed:1,start:w.state.spawn,maps:[{id:'sandbox',name:'sandbox',kind:'sandbox',width:14,height:7,portals:[],npcs:0,items:0}],npcs:[],player:structuredClone(w.player),stats:{maps:1,npcs:0,creatures:0,items:0,itemKinds:0,fixtures:0}}
  const save=JSON.parse(JSON.stringify(new Game(e).save()))
  const game=Game.load(save,index,buildOntology(),restoreLibrary(rules,save.library,buildOntology()))
  game.loadMapData(map)
  assert.deepEqual(restoreWorkshopPackages(game.engine),[])
  return game.engine
}
function shape(obj, keys) {
  check(obj && typeof obj==='object' && !Array.isArray(obj))
  assert.deepEqual(Object.keys(obj).sort(),keys.split(' ').sort())
}
function enchant(brief, data) {
  let spent=0
  for (const [i,def] of data.entries()) {
    shape(def,'ticks cooldown buff')
    shape(def.buff,'imbue damage')
    const [sequence,last,off,ready,power]=brief[i]
    const {ticks,cooldown,buff}=def
    check(['fire','lightning','ice','all'].includes(buff.imbue))
    check(Number.isInteger(ticks)&&ticks>last&&ticks<=off)
    check(Number.isInteger(cooldown)&&cooldown>=2*ticks&&cooldown<=ready)
    check([0,.05,.10,.15,.20,.25,.30].includes(buff.damage))
    spent+=ticks+Math.round(100*buff.damage)
    const eng=arena(), w=eng.world, p=w.player, target=w.get('foe')
    const katana=eng.author(()=>w.create('item/weapon/blade/katana',{on:'hand',holder:p.id},{props:{power:4}}))
    const strike=()=>combatStrike(w,p,target,100,1,katana,true)
    const learn=(id,active)=>{
      const base=SKILL_BY_ID['flame-enchant']
      eng.skills.set(id,{...base,id,active:{kind:'buff',...active}})
      eng.author(()=>{w.setProp(p,'profession',base.profession);w.setProp(p,'path',[base.path].flat()[0]);w.addTag(p,'skill:'+id);w.setProp(p,'critChance',0)})
      check(setSkill(eng,0,id)&&cast(eng,0))
    }
    learn('prior',data[(i+1)%data.length])
    learn('trial',def)
    assert.equal(p.combat.buffs.prior,undefined)
    assert.equal(castLeft(eng,p,'trial'),cooldown)
    assert.equal(cast(eng,0),false)
    for (const el of sequence) {
      const hit=strike()
      assert.equal(hit.element,el)
      check(hit.power+1e-8>=power, String(hit.power)+" vs "+power)
    }
    for(let t=0;t<last;t++) eng.tick()
    check(strike().element)
    for(let t=last;t<off;t++) eng.tick()
    assert.equal(strike().element,undefined)
    assert.equal(strike().power,100)
    for(let t=off;t<ready;t++) eng.tick()
    check(cast(eng,0))
    check(strike().element)
  }
  return spent
}
function channel(brief,data) {
  let spent=0
  const uses=[{id:'wear',capability:'wear',target:'self',label:'Wear'}]
  for(const [i,p] of data.entries()) {
    const [effect,distance,deadline,minPower]=brief[i]
    check(p && typeof p==='object')
    if(effect==='mode') {
      shape(p,'cost duration cooldown')
      check(Number.isInteger(p.duration)&&p.duration>=distance&&p.duration<=100)
      check(Number.isInteger(p.cooldown)&&p.cooldown>=Math.max(50,p.duration)&&p.cooldown<=deadline)
      check(Number.isInteger(p.cost)&&p.cost>=Math.ceil(p.duration/5)&&p.cost>=5&&p.cost<=30)
    } else {
      shape(p,'element variantChance power cost range cooldown')
      check(['fire','water','wind','earth'].includes(p.element))
      check([0,1].includes(p.variantChance)&&(p.variantChance===0||['fire','water'].includes(p.element)))
      check(Number.isInteger(p.range)&&p.range>=distance&&p.range<=6)
      check(Number.isInteger(p.power)&&p.power>=minPower&&p.power<=5)
      check(Number.isInteger(p.cooldown)&&p.cooldown>=10+p.power*2&&p.cooldown<=deadline)
      check(Number.isInteger(p.cost)&&p.cost>=p.power+Math.ceil(p.range/2)+p.variantChance&&p.cost<=10)
    }
    spent+=p.cost
    uses.push({id:'use'+i,capability:effect==='mode'?'empower':'channel',target:effect==='mode'?'self':'creature',label:'Action '+i,params:p})
  }
  const pkg={id:'pilot',revision:1,typeId:'item/valuable/amulet',plan:{version:1,uses}}
  const ref={e:'foe'}
  for(const [i,[effect,distance]] of brief.entries()){
    const eng=arena(), w=eng.world, foe=w.get('foe'), id='use'+i
    const snapshot=()=>JSON.stringify([w.state,eng.lib.toJSON()])
    const before=snapshot(), report=trialWorkshopPackage(eng,pkg)
    assert.deepEqual(report.errors,[])
    assert.equal(snapshot(),before)
    assert.deepEqual(registerWorkshopPackage(eng,pkg,report).errors,[])
    const target=effect==='mode'?undefined:ref
    const use=(e,action=id)=>runWorkshopUse(e,'pilot',action,target,'focus')
    const pre=snapshot()
    check(!use(eng))
    assert.equal(snapshot(),pre)
    check(runWorkshopUse(eng,'pilot','wear',undefined,'focus'))
    eng.author(()=>{
      w.place(foe,{on:'tile',map:'sandbox',x:2+(effect==='mode'?2:distance),y:3})
      if (['frozen','electrified'].includes(effect)) w.setStatus(ref,'wet',400)
      if (effect==='wet') w.setStatus(ref,'burning',400)
    })
    const hunger=w.num(w.player,'hunger')
    check(use(eng))
    assert.equal(w.num(w.player,'hunger'),hunger-data[i].cost)
    const clock=workshopChannelState(eng,'pilot')
    if(effect==='mode') {
      assert.equal(clock.empoweredUntil,w.state.tick+data[i].duration)
      assert.equal(clock.empowerReadyAt,w.state.tick+data[i].cooldown)
    } else {
      assert.equal(clock.readyAt,w.state.tick+data[i].cooldown)
      check(w.num(foe,'hp')<100)
      if(effect==='push') assert.equal(w.posOf(foe).x,4+distance)
      else check(w.hasStatus(ref,effect))
      if(effect==='wet') check(!w.hasStatus(ref,'burning'))
    }
    const again=reload(eng)
    assert.deepEqual(workshopChannelState(again,'pilot'),clock)
    const stored=JSON.stringify(again.world.state)
    check(!use(again))
    assert.equal(JSON.stringify(again.world.state),stored)
    if(effect==='mode') {
      check(runWorkshopUse(again,'pilot','use0',ref,'focus'))
      assert.deepEqual(new Set(again.trace.filter(t=>t.ev.kind==='impulse/element').map(t=>t.ev.params.element)),new Set(['fire','water','wind','earth']))
    } else {
      for(const [j,[other]] of brief.entries()) if(j!==i&&other!=='mode') check(!use(again,'use'+j))
      assert.equal(JSON.stringify(again.world.state),stored)
    }
    const deadline=effect==='mode'?clock.empowerReadyAt:clock.readyAt
    while(again.world.state.tick<deadline) again.tick()
    const live=again.world
    if(effect!=='mode') again.author(()=>live.place(live.get('foe'),{on:'tile',map:'sandbox',x:2+distance,y:3}))
    const beforeReuse=live.num(live.player,'hunger')
    check(use(again), 'reuse after recovery')
    assert.equal(live.num(live.player,'hunger'),beforeReuse-data[i].cost)
  }
  return spent
}
const actor = {key:'actor',type:'actor/person/player',x:5,y:5,props:{hp:30,maxHp:100,hunger:10,maxHunger:100}}
const world = (items, onto=buildOntology()) => buildSandbox({
  terrain:Array.from({length:13},()=>Array(13).fill('grass')),
  entities:[structuredClone(actor),...items],event:{}
},onto,new RuleLibrary(BASE_RULES))
const integer=(n,min,max)=>check(Number.isInteger(n)&&n>=min&&n<=max)
function keys(obj, fields) {
  check(obj && typeof obj==='object' && !Array.isArray(obj))
  assert.deepEqual(Object.keys(obj).sort(),fields.split(' ').sort())
}
function dot(x,y){return x.reduce((s,n,i)=>s+n*y[i],0)}
function craft(input,c) {
  const potion=c.kind==='alchemy'
  check(Array.isArray(input) && input.length===c.orders.length)
  const used=c.stock.map(()=>0)
  for(const [i,row] of input.entries()){
    const order=c.orders[i]
    keys(row,potion?'needs heal':'needs station')
    check(Array.isArray(row.needs)&&row.needs.length===used.length)
    row.needs.forEach((n,k)=>{integer(n,0,order.max);used[k]+=n})
    assert.equal(row.needs.reduce((a,b)=>a+b),order.units)
    check(row.needs.filter(n=>n>0).length>=2)
    check(row.needs[order.required]>=1)
    const potency=dot(row.needs,c.weight)
    check(potency>=order.floor&&potency<=order.cap)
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
  check(used.every((n,i)=>n<=c.stock[i]))
}

function monster(data, spec){
  keys(data,'tags element')
  check(Array.isArray(data.tags)&&data.tags.length===spec.tags&&new Set(data.tags).size===data.tags.length)
  check(data.tags.every(t=>typeof t==='string'&&Object.hasOwn(TAG_AFFINITY,t)))
  check(spec.allowed.includes(data.element))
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
    spec.damage[element]=200-w.num(w.get('foe'),'hp')
  }
}

function skills(data,c){
  check(Array.isArray(data)&&data.length===c.rounds.length)
  let cost=0
  for(const [i,a] of data.entries()){
    keys(a,'kind range cooldown')
    check(['pierce','nova','arc'].includes(a.kind))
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
    check(setSkill(eng,0,id)&&cast(eng,0))
    assert.equal(castLeft(eng,p,id),a.cooldown)
    check(!cast(eng,0))
    const hit=targets.map(t=>w.num(w.get(t.key),'hp')<300)
    assert.deepEqual(hit,c.rounds[i].hit)
  }
  check(cost<=c.budget)
}
// Replay the submitted design. Only the agent's JSON crosses the sandbox boundary.
const [card,file,logs]=process.argv.slice(2)
const c=JSON.parse(fs.readFileSync(card,'utf8'))
function list(v,n) {check(Array.isArray(v) && v.length===n)}
function word(x,choices) {check(typeof x==='string' && choices.includes(x))}
function contract(c){
function blade(a) {
  keys(a,'imbue ticks cooldown bonus')
  const {imbue,ticks,cooldown,bonus}=a, elements=['fire','ice','lightning']
  word(imbue,[...elements,'all'])
  integer(ticks,6,24);integer(cooldown,2*ticks,56);integer(bonus,5,30)
  check(ticks%2===0 && cooldown%4===0 && bonus%5===0)
  check(2*ticks+bonus+56-cooldown<=c.forge)
  const strikes=imbue==='all'?[...elements,'fire']:Array(4).fill(imbue)
  enchant([[strikes,ticks-1,ticks,cooldown,100+bonus]],[{ticks,cooldown,buff:{imbue,damage:bonus/100}}])
  for(const [i,test] of c.trials.entries()){
    let cycle=-1,next=0,score=0
    for(const [j,time] of test.times.entries()){
      const epoch=Math.floor(time/cooldown)
      if(epoch!==cycle){cycle=epoch;next=0}
      if(time%cooldown>=ticks)continue
      const el=strikes[next%3]
      score+=bonus+(el===test.weak[j]?25:0)
      next++
    }
    check(i===2?score<=test.limit:score>=test.limit)
  }
}
function amulet(a) {
  keys(a,'runes')
  check(a.runes && typeof a.runes==='object' && !Array.isArray(a.runes))
  assert.deepEqual(Object.values(a.runes).sort(),['force','light','reach'])
  const elements={burning:'fire',wet:'water',frozen:'water',electrified:'fire',push:'wind',stunned:'earth'}
  const actions=new Map(),brief=[]
  for(const [effect,lens] of Object.entries(a.runes)){
    check(Object.hasOwn(elements,effect))
    const [p,d]=c.runes[effect]
    const element=elements[effect], power=p+Number(lens==='force'), range=d+Number(lens==='reach')
    const variantChance=Number(['frozen','electrified'].includes(effect))
    const cost=power+Math.ceil(range/2)+variantChance+Number(lens!=='light')
    const cooldown=10+power*2
    actions.set(effect,{element,power,range,variantChance,cost,cooldown})
    brief.push([effect,range,cooldown,power])
  }
  for(const waves of c.routes){
    let hunger=c.hunger
    for(const [a,b,dist,min,window] of waves){
      const choices=[actions.get(a),actions.get(b)].filter(x=>x && x.power>=min && x.range>=dist && x.cooldown<=window)
      check(choices.length)
      hunger-=Math.min(...choices.map(x=>x.cost))
      check(hunger>=0)
    }
  }
  channel(brief,[...actions.values()])
}
function creature(a) {
  keys(a,'hp element tags')
  const {hp,element,tags}=a
  integer(hp,60,100);check(hp%5===0)
  list(tags,3)
  for(const t of tags)word(t,c.traits)
  const damage=Object.fromEntries(c.elements.map(x=>[x,0]))
  monster({element,tags},{allowed:c.elements,tags:3,damage})
  const loss=seq=>seq.reduce((sum,e)=>sum+damage[e],0)
  for(const row of c.habitat)check(loss(row)<hp)
  for(const row of c.hunts)check(loss(row.slice(0,2))<hp && loss(row)>=hp)
}
function drill(a) {
  keys(a,'A B cycle')
  const {cycle}=a
  check(typeof cycle==='string' && /^[AB-]{5}$/.test(cycle))
  const abilities=[],rounds=[]
  let mana=c.mana
  for(const key of ['A','B']){
    list(a[key],2)
    const [kind,range]=a[key]
    word(kind,['arc','pierce','nova']);integer(range,1,kind==='arc'?1:5)
    const gap={arc:1,pierce:2,nova:3}[kind]
    let ready=1,shots=0
    for(let beat=1;beat<=5;beat++)if(cycle[beat-1]===key){
      check(beat>=ready);ready=beat+gap;shots++
      mana-=range*(kind==='nova'?3:2)
    }
    check(shots>=2 && mana>=0)
    const cooldown=10+3*range
    const tiles=[[1,0],[1,-1],[1,1],[2,0],[3,0],[4,0],[5,0],[0,2],[-2,1],[2,-2]]
    const hit=tiles.map(([x,y])=>kind==='arc'?x===1&&Math.abs(y)<=1:
      kind==='nova'?Math.max(Math.abs(x),Math.abs(y))<=range:y===0&&x>0&&x<=range)
    rounds.push({tiles,hit,ready:cooldown})
    abilities.push({kind,range,cooldown})
  }
  check(a.A[0]!==a.B[0])
  for(const lane of c.lanes){
    function hit(x,y,t){
      const key=cycle[t-1]
      if(key==='-')return false
      const {tiles,hit}=rounds[key==='A'?0:1]
      const index=tiles.findIndex(([i,j])=>x===i&&y===j)
      check(index>=0)
      return hit[index]
    }
    check(!hit(...lane.ally))
    for(const [x,y,start,end] of lane.foes){
      let safe=false
      for(let t=start;t<=end;t++)safe ||= hit(x,y,t)
      check(safe)
    }
  }
  skills(abilities,{rounds,budget:100})
}
function recipe(needs,goods,station){
  const required=needs.findIndex(x=>x>0)
  const units=needs.reduce((s,n)=>s+n,0)
  const weight=needs.map(()=>1)
  const value=dot(needs,weight)
  craft([{needs,station}],{
    kind:'craft',goods,stock:needs,weight,names:['Field kit'],zh:['行装'],
    orders:[{units,required,place:station,max:3,floor:value,cap:value}]})
}
function workshop(a){
  keys(a,'tool patch carry')
  const {tool,patch,carry}=a
  integer(carry,1,3)
  for(const [arr,lo,hi] of [[tool,4,6],[patch,2,3]]){
    list(arr,4)
    for(const n of arr)integer(n,0,3)
    check(arr.filter(x=>x>0).length>=2)
    integer(arr.reduce((s,n)=>s+n,0),lo,hi)
  }
  for(const trip of c.trips){
    let life=dot(tool,c.strength),left=carry
    const max=life
    const stock=tool.map((v,i)=>v+carry*patch[i])
    check(stock.every((v,i)=>v<=trip.stock[i]) && dot(stock,c.weight)<=trip.load)
    for(const wear of trip.wear){
      if(life<wear){
        check(left>0);left--
        life=Math.min(max,life+dot(patch,c.repair))
      }
      life-=wear;check(life>=0)
    }
  }
  recipe(tool,c.items,'bench');recipe(patch,c.items,'loom')
}
function medicine(a){
  keys(a,'A B doses')
  const {doses}=a
  check(typeof doses==='string' && /^[AB-]{8}$/.test(doses))
  check(doses.includes('A')&&doses.includes('B')&&doses.replaceAll('-','').length===3)
  const brews={}
  for(const key of ['A','B']){
    list(a[key],2)
    for(const herb of a[key])word(herb,Object.keys(c.herbs))
    const [x,y]=a[key].map(h=>c.herbs[h])
    brews[key]=x.map((n,i)=>n+y[i])
  }
  check(new Set([...a.A,...a.B]).size===4)
  for(const route of c.routes){
    let hp=c.hp,load=0,old=0,current=0
    for(const [i,damage] of route.entries()){
      hp=Math.min(30,hp+old+current);old=current;current=0
      load=Math.max(0,load-2)
      if(doses[i]!=='-'){
        const [heal,regen,tox]=brews[doses[i]]
        load+=tox;check(load<=c.toxicity)
        hp=Math.min(30,hp+heal+1);current=regen
      }
      hp-=damage;check(hp>0)
    }
    check(hp>=5)
  }
  const goods=['log','plank']
  for(const key of ['A','B']){
    // Check immediate recovery through the native potion contract. Herbs are scenario ingredients.
    const [x,y]=a[key].map(h=>c.herbs[h][0])
    const needs=[1,1]
    craft([{needs,heal:x+y}],{kind:'alchemy',goods,weight:[x,y],stock:needs,
      names:['Field tonic'],zh:['行军药水'],orders:[{units:2,required:0,max:1,floor:x+y,cap:x+y}]})
  }
}
function scroll(a) {
  keys(a,'scroll')
  check(typeof a.scroll==='string' && /^[NESWnesw]+$/.test(a.scroll) && a.scroll.length<=c.turns)
  for(const map of c.realms){
    const eng=world([]),w=eng.world
    let x=0,y=4,left=c.mana,found=0
    const visited=new Set([20])
    for(const command of a.scroll){
      const upper=command.toUpperCase()
      const [dx,dy]={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]}[upper]
      const reach=command===upper?1:2
      left-=reach===1?1:3
      x+=dx*reach;y+=dy*reach
      check(left>=0 && x>=0 && y>=0 && x<5 && y<5 && map[y][x]!=='#' && !visited.has(y*5+x))
      visited.add(y*5+x)
      eng.author(()=>w.place(w.player,{on:'tile',map:'sandbox',x:x+3,y:y+3}))
      check(w.posOf(w.player).x===x+3 && w.posOf(w.player).y===y+3)
      if(map[y][x]==='*')found++
    }
    check(map[y][x]==='G' && found===2)
  }
}
  return {blade,amulet,workshop,medicine}
}
// V3 encounters. The mounted handbook contains all the inputs used by these rules.
function twoTeams(a) {
  keys(a,'east west')
  const lenses=['reach','force','light']
  for(const obj of [a.east,a.west])keys(obj,'reach force light')
  const effects=[...Object.values(a.east),...Object.values(a.west)]
  check(effects.every(e=>typeof e==='string'))
  assert.deepEqual(effects.sort(),Object.keys(c.runes).sort())
  for(let shift=0;shift<2;shift++){
    let food=c.hunger
    for(const [team,deck] of [a.east,a.west].entries()){
      const installed={},actions=new Map()
      for(const [i,socket] of lenses.entries()){
        const effect=deck[socket],lens=lenses[(i+shift)%3]
        installed[effect]=lens
        const [p,d]=c.runes[effect]
        const range=d+Number(lens==='reach'),power=p+Number(lens==='force')
        actions.set(effect,{power,range,delay:10+2*power,
          cost:power+Math.ceil(range/2)+Number(['frozen','electrified'].includes(effect))+Number(lens!=='light')})
      }
      for(const [x,y,z,d,p,window] of c.boards[team][shift]){
        const costs=[x,y,z].map(effect=>actions.get(effect))
          .filter(r=>r && r.power>=p && r.range>=d && r.delay<=window).map(r=>r.cost)
        check(costs.length>0)
        food-=Math.min(...costs)
        check(food>=0)
      }
      // Exercise the installed runes with native cooldown, save and reload probes.
      contract({runes:c.runes,routes:[]}).amulet({runes:installed})
    }
  }
}
function escort(a){
  keys(a,'pierce nova cycle')
  const {cycle,pierce,nova}=a
  integer(pierce,1,5);integer(nova,1,5)
  check(typeof cycle==='string' && /^[APN-]{8}$/.test(cycle))
  const abilities=[],rounds=[],hits=new Map()
  const tiles=[[1,0],[1,-1],[1,1],[2,0],[3,0],[4,0],[5,0],[0,2],[-2,1],[2,-2]]
  let mana=c.mana
  for(const [key,kind,range,gap] of [['A','arc',1,1],['P','pierce',pierce,2],['N','nova',nova,3]]){
    let next=0,count=0
    for(let t=0;t<8;t++)if(cycle[t]===key){
      check(t>=next);next=t+gap;count++
      mana-=(key==='N'?3:2)*range
    }
    check(count>=2 && mana>=0)
    const covers=(x,y)=>key==='A'?x===1&&Math.abs(y)<=1:
       key==='P'?y===0&&x>=1&&x<=range:Math.max(Math.abs(x),Math.abs(y))<=range
    hits.set(key,covers)
    const cooldown=10+3*range
    abilities.push({kind,range,cooldown})
    rounds.push({tiles,hit:tiles.map(([x,y])=>covers(x,y)),ready:cooldown})
  }
  function struck(x,y,t){return cycle[t-1]!=='-' && hits.get(cycle[t-1])(x,y)}
  for(const lane of c.lanes){
    for(const [x,y,t] of lane.friends)check(!struck(x,y,t))
    for(const [x,y,start,end,n] of lane.foes){
      let count=0
      for(let t=start;t<=end;t++)if(struck(x,y,t))count++
      check(count>=n)
    }
  }
  skills(abilities,{rounds,budget:100})
}
function pair(a){
  keys(a,'scout guard')
  const prices=[]
  for(const [i,x] of [a.scout,a.guard].entries()){
    contract(c.blades[i]).blade(x)
    prices.push(2*x.ticks+x.bonus+56-x.cooldown)
  }
  check(a.scout.imbue!==a.guard.imbue && a.scout.cooldown!==a.guard.cooldown)
  check(prices[0]+prices[1]<=c.forge)
}
function mirror(a){
  keys(a,'scroll')
  check(typeof a.scroll==='string' && /^[NESWnesw]+$/.test(a.scroll) && a.scroll.length<=c.turns)
  for(const map of c.realms){
    const eng=world([]),w=eng.world,seen=new Set([20])
    let x=0,y=4,flip=false,left=c.mana,items=0
    for(const ch of a.scroll){
      const [dx,dy]={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]}[ch.toUpperCase()]
      const step=ch===ch.toUpperCase()?1:2
      left-=step===1?1:3
      x+=step*dx*(flip?-1:1);y+=step*dy
      check(left>=0 && x>=0 && x<5 && y>=0 && y<5 && map[y][x]!=='#' && !seen.has(y*5+x))
      seen.add(y*5+x)
      if(map[y][x]==='@')flip=true
      if(map[y][x]==='*')items++
      eng.author(()=>w.place(w.player,{on:'tile',map:'sandbox',x:x+3,y:y+3}))
      check(w.posOf(w.player).x===x+3 && w.posOf(w.player).y===y+3)
    }
    check(flip && items===2 && map[y][x]==='G')
  }
}
function run(a){
  if(c.kind==='channel')forgeRunes(a)
  else if(c.kind==='skills')balance(a)
  else if(c.kind==='enchant')pair(a)
  else if(c.kind==='fantasy')mirror(a)
  else if(c.kind==='craft'||c.kind==='alchemy'){
    for(const climate of c.climates){
      const play=contract(climate)
      if(c.kind==='craft')play.workshop(a)
      else play.medicine(a)
    }
  }else throw Error('Unknown task family')
}
// Both teams use the daytime sockets for forging. Check the entire firing sequence.
function forgeRunes(a){
  keys(a,'east west order')
  list(a.order,6)
  check(a.order.every(e=>typeof e==='string'))
  assert.deepEqual([...a.order].sort(),Object.keys(c.runes).sort())
  const socket=new Map()
  for(const deck of [a.east,a.west]){
    keys(deck,'reach force light')
    for(const [lens,e] of Object.entries(deck))socket.set(e,lens)
  }
  const state=[5,5,5,5]
  for(const effect of a.order){
    check(socket.has(effect))
    const adjust=c.lenses[socket.get(effect)]
    for(let j=0;j<4;j++){
      state[j]+=c.changes[effect][j]+adjust[j%2]
      check(state[j]>=0 && state[j]<=10)
    }
  }
  twoTeams({east:a.east,west:a.west})
}
function balance(a){
  keys(a,'pierce nova cycle steps')
  const {pierce,nova,cycle,steps}=a
  check(typeof steps==='string' && steps.length===8 && /^[LRB]+$/.test(steps))
  for(const [ch,count] of [['L',3],['R',3],['B',2]])check([...steps].filter(x=>x===ch).length===count)
  escort({pierce,nova,cycle})
  for(const gusts of c.gusts){
    let energy=c.initial,lean=0
    for(let t=0;t<8;t++){
      const key=cycle[t],step=steps[t]
      energy=Math.min(8,energy+(step==='B'?4:2))-({A:2,P:pierce,N:nova+1,'-':0}[key])
      lean+=gusts[t]+({L:-2,R:2,B:0}[step])+({A:-1,P:1,N:0,'-':0}[key])
      check(energy>=0 && Math.abs(lean)<=3)
    }
  }
}
let reward=0
try {
  const stat=fs.lstatSync(file)
  check(stat.isFile() && stat.size<=8192)
  const data=JSON.parse(fs.readFileSync(file,'utf8'))
  run(data);reward=1
} catch(e){
  if(!(e instanceof assert.AssertionError || e instanceof SyntaxError || e?.code==='ENOENT'))throw e
}
fs.mkdirSync(logs,{recursive:true})
fs.writeFileSync(logs+'/reward.txt',reward+'\n')
fs.writeFileSync(logs+'/reward.json',JSON.stringify({reward})+'\n')
