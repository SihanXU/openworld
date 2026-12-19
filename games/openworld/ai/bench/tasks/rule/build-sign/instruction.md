# Turn a post into a sign

I've put up a post for a sign. A blow from the smith's hammer should finish the job.

Fill in the missing response to `impulse/strike` for `fixture/build/post`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/strike {"power":5,"edge":"blunt"}
- undefined at: core/strike (branches !{"all":[{"any":[{"is":{"role":"host","sel":{"type":"structure","notTags":["locked"]}}},{"is":{"role":"host","sel":{"type":"fixture","tags":["portable"],"notTags":["locked"]}}}]},{"any":[{"has":{"role":"instrument","tag":"tool:axe"}},{"has":{"role":"instrument","tag":"tool:pickaxe"}},{"has":{"role":"instrument","tag":"tool:hammer"}}]}]} → !{"prop":{"role":"host","key":"maxHp","cmp":{"gt":0}}} → !{"param":{"key":"element","cmp":{"ne":""}}}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"sign post","type":"fixture/build/post","tags":["unfinished","wooden","flammable"],"statuses":[],"props":{}}
- source = instrument: {"name":"Smith Hammer","type":"item/tool/smith_hammer","tags":["portable","tool","tool:hammer"],"statuses":[],"props":{"value":4.69,"power":3}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"build/unpost","on":"impulse/strike","host":{"type":"fixture/build/post"},"doc":"Nothing put into unfinished work is lost: it comes apart into its materials.","tree":{"if":{"has":{"role":"instrument","tag":"tool:axe"}},"then":{"do":[{"op":"spawn","type":"item/material/plank","at":"tileOf:host","count":1},{"op":"spawn","type":"item/material/stick","at":"tileOf:host","count":1},{"op":"vfx","fx":"dust"},{"op":"log","text":{"en":"{host} comes apart.","zh":"{host}被拆开了。"}},{"op":"destroy"}]}}},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/strike","on":"impulse/strike","doc":"A blow on something with no answer of its own: a built thing that can be carried (a bed, a workbench, a chest, a wall) struck with a tool (an axe, a pickaxe, a hammer) comes loose whole, what it holds spilling, to be picked up — not a locked one, which is only worn; else what has durability loses it (as well as the instrument works on what it is made of; nothing if the instrument is softer — too hard), and the element the blow carries reaches it; a plain blow on what cannot break is undefined."},
{"id":"farm/harvest","on":"impulse/strike","host":{"type":"fixture","tags":["crop","ripe"]},"doc":"A sickle harvests a ripe crop: its yield and two seeds (a perennial grows back); more by the harvester's skills — Bountiful, Farmer, the skill of the crop's kind (crop:<kind>), Golden Harvest, Perennial Keeper (life.ts)."}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/build/post"},"on":"impulse/strike","tree":{"do":[]}}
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

Host: sign post (`host`, fixture/build/post); source: Smith Hammer (`instrument`, item/tool/smith_hammer); actor: you (`actor`, actor/person/player). Parameters: power `5`, edge `blunt`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/build/post): becomes fixture/sign

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: sign post (`host`, fixture/build/post); source: Redmarch Smith Hammer (`instrument`, item/tool/smith_hammer/redmarch_redmarch_smith_hammer); actor: you (`actor`, actor/person/player). Parameters: power `5`, edge `blunt`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/build/post): becomes fixture/sign

Twenty ticks after the event the world is the same as at one tick.
