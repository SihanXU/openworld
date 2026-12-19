# Help a fallen fairy recover

When my fairy's down time ends, she needs enough health to get back up.

Fill in the missing response to `time/timer` for `actor/companion/fairy`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: time/timer {"status":"down","at":9915}
- undefined at: core/stage; while nobody answers: [{"op":"grow"}]
- whose and where: it is nobody's; no one is near
- host: {"name":"fairy","type":"actor/companion/fairy","tags":["agent","companion","living","airborne","essential","fairy","winged"],"statuses":["wet"],"props":{"level":1,"material":"flesh","hp":0,"maxHp":10,"atk":0,"def":0,"speed":2,"sight":8,"handsRange":2,"companion":"player","wear:feet":"carry.119"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry","wet"],"props":{"level":1,"material":"flesh","hp":21,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":10,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.boneisle":1,"visited.nailgate.piet":1,"karma":-12,"visited.frostfang.snowmoor-farm":1,"visited.reedbend.cabin":1,"visited.reedbend":1,"visited.nailgate":1}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/time","on":"time","doc":"Time passing is no change unless the host says.","tree":{"do":[]}},
{"id":"core/stage","on":"time/timer","doc":"A clock running out: a thing in a stage whose clock it is becomes what its stage says next (a stump a tree, a sprout a young plant, thin ice water; a hen lays); for anything else, no change.","tree":{"undefined":true,"default":[{"op":"grow"}]}},
{"id":"body/bleed","on":"time/period","host":{"type":"actor","status":["bleeding"]},"doc":"A bleeding body loses 1 health a second, through any defence (Hemorrhage's wound): in the name of whoever opened it.","tree":{"if":{"param":{"key":"status","cmp":"bleeding"}},"then":{"do":[{"op":"hurt","amount":1,"pierce":true}]},"else":"inherit"}},
{"id":"body/adrenaline","on":"time/period","host":{"type":"actor","status":["adrenaline"],"tags":["skill:adrenaline"]},"doc":"Adrenaline (the skill): while the rush lasts the body mends 1 a second.","tree":{"if":{"param":{"key":"status","cmp":"adrenaline"}},"then":{"do":[{"op":"heal","amount":1}]},"else":"inherit"}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/companion/fairy"},"on":"time/timer","tree":{"do":[]}}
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

A status ran out on the host (params status, at: its scheduled deadline; actor: who gave it).

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: fairy (`host`, actor/companion/fairy; status wet); actor: you (`actor`, actor/person/player; status hungry, wet). Parameters: status `down`, at `9915`.

One tick after the event:
- `host` (actor/companion/fairy): hp +6

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player; status hungry). Parameters: status `down`, at `6215`.

One tick after the event:
- `host` (actor/companion/fairy): hp +6

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: fairy (`host`, actor/companion/fairy); actor: storm wisp (`actor`, actor/creature/wisp/storm_wisp). Parameters: status `down`, at `4905`.

One tick after the event:
- `host` (actor/companion/fairy): gains status wet (the scene's own course)
- `host` (actor/companion/fairy): hp +6
- `host` (actor/companion/fairy): stands at 3,4 (was at 3,3) (the scene's own course)

Twenty ticks after the event (against the scene before it):
- `host` (actor/companion/fairy): gains status wet (the scene's own course)
- `host` (actor/companion/fairy): hp +6
- `host` (actor/companion/fairy): stands at 1,5 (was at 3,3) (the scene's own course)
