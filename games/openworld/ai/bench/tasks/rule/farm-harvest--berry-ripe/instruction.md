# Cut berries and let the bush regrow

Harvest ripe berries with a sickle and leave the bush in the ground for another crop.

Fill in the missing response to `impulse/strike` for `fixture/crop/berry/ripe`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/strike {"power":4,"edge":"cut"}
- undefined at: core/strike (branches !{"all":[{"any":[{"is":{"role":"host","sel":{"type":"structure","notTags":["locked"]}}},{"is":{"role":"host","sel":{"type":"fixture","tags":["portable"],"notTags":["locked"]}}}]},{"any":[{"has":{"role":"instrument","tag":"tool:axe"}},{"has":{"role":"instrument","tag":"tool:pickaxe"}},{"has":{"role":"instrument","tag":"tool:hammer"}}]}]} → !{"prop":{"role":"host","key":"maxHp","cmp":{"gt":0}}} → !{"param":{"key":"element","cmp":{"ne":""}}}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"berry bush in fruit","type":"fixture/crop/berry/ripe","tags":["crop","plant","perennial","crop:berry","ripe"],"statuses":[],"props":{"yield":2,"yieldType":"item/food/berries","seedType":"item/seed/berry","growHours":2,"regrowType":"fixture/crop/berry/young"}}
- source = instrument: {"name":"Sickle","type":"item/tool/sickle","tags":["portable","tool","tool:sickle","sharp"],"statuses":[],"props":{"value":6.25,"power":2}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"farm/dig-up","on":"impulse/strike","host":{"type":"fixture","tags":["crop"]},"doc":"A shovel lifts a plant and gives back its seed.","tree":{"if":{"has":{"role":"instrument","tag":"tool:shovel"}},"then":{"do":[{"op":"log","text":{"en":"You dig up {host}.","zh":"你挖出了{host}。"}},{"op":"spawn","type":"@prop:host.seedType","at":"tileOf:host","count":{"prop":"digSeeds","of":"actor"}},{"op":"transform","into":"@prop:seedType"},{"op":"vfx","fx":"dust"}]}}},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/strike","on":"impulse/strike","doc":"A blow on something with no answer of its own: a built thing that can be carried (a bed, a workbench, a chest, a wall) struck with a tool (an axe, a pickaxe, a hammer) comes loose whole, what it holds spilling, to be picked up — not a locked one, which is only worn; else what has durability loses it (as well as the instrument works on what it is made of; nothing if the instrument is softer — too hard), and the element the blow carries reaches it; a plain blow on what cannot break is undefined."},
{"id":"core/receive-surface","on":"impulse/receive","host":{"type":"fixture","tags":["surface"]},"doc":"A table, counter, bench or altar takes what is set on it (it lies on that tile).","tree":{"if":{"none":"item"},"then":"inherit","else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"tile","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You set {item} on {host}.","zh":"你把{item}放在了{host}上。"}}]}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/crop/berry/ripe"},"on":"impulse/strike","tree":{"do":[]}}
```

The engine puts the rule at the missing branch. Use role names, not individual scene IDs. Additional rules follow the same path convention, one object per file. Only add new types or statuses under `types/` or `statuses/` if necessary. Leave the rest of the workspace alone.

- A tree is an outcome `{"do":[...]}` or a branch `{"if":condition,"then":tree,"else":tree}`. An empty list does nothing. Use `{"undefined":true}` to leave an unrelated case open.
- Conditions include `{"param":{"key":"...","cmp":"..."}}`, `{"has":{"role":"host","status":"..."}}`, `{"is":{"role":"target","sel":{"type":"item"}}}`, `{"prop":{"role":"host","key":"...","cmp":{"gte":1}}}`, `{"same":["actor","target"]}`, `{"none":"item"}`, `{"all":[...]}`, `{"any":[...]}` and `{"not":condition}`. A type also matches its descendants.
- Each effect is a flat object such as `{"op":"log","text":{"en":"..."}}`. Write only to the host. To affect another role, send it an impulse. Its own rules decide how it responds.

### Common effects

Use the operation name as `op` and put its arguments beside it. A question mark marks an optional field.

```text
addStatus(status, duration?)   removeStatus(status)   open() toggles the open status
setProp(key, value)   addProp(key, delta, min?, max?)   addTag(tag)   removeTag(tag)
hurt(amount, element?, pierce?, blow?)   heal(amount)   feed(amount)   gainXp(amount)
moral(key, delta)   trophy()   say(text, who?)   log(text)   vfx(fx, at?)
wear()   learn(book?)   posture()   ashore()   grow()   destroy()   transform(into)
spawn(type, at, count?, into?)   move(to, into?)   dropContents()   loosen()
emit(impulse, to, params?, actor?, item?, other?)
```

Use `moral` for `karma` or `faith`. Amounts can be numbers, `{"param":"power"}` or `{"prop":"...","of":"host"}`, optionally scaled with `mul` and offset with `add`. For placement, `at` and `to` name roles and `into` is `tile`, `contents` or `hand`. A type can come from a host property via `@prop:key` for transform or `@prop:host.key` for spawn.

An impulse uses its short name, for example `{"op":"emit","impulse":"push","to":"target","params":{"dir":"up"}}`. Common names and parameters are `strike(power, edge, element?)`, `element(element, power)`, `coat(substance)`, `restore(which, amount)`, `settle(pose, status?)`, `taken(into)`, `receive`, `offered`, `handle` and `notify(what, value)`.

## Replay requirements

The `instrument` delivers a strike with `power`, an `edge` (cut, blunt, pierce or dig) and sometimes an `element`.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response.

### Case 1

Host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Sickle (`instrument`, item/tool/sickle); actor: you (`actor`, actor/person/player). Parameters: power `4`, edge `cut`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 2 x item/food/berries
- new: 2 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Barley Sickle (`instrument`, item/tool/sickle/tithe_barley_sickle); actor: you (`actor`, actor/person/player). Parameters: power `4`, edge `cut`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 2 x item/food/berries
- new: 2 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.
