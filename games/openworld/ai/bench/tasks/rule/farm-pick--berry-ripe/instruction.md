# Pick ripe berries by hand

Let me pick the fruit by hand and keep the bush growing where it stands.

Fill in the missing response to `impulse/handle` for `fixture/crop/berry/ripe`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/handle
- undefined at: core/handle; while nobody answers: [{"op":"log","text":{"en":"You run a hand over {host}.","zh":"你伸手摸了摸{host}。"}}]
- whose and where: it is nobody's; no one is near
- host: {"name":"berry bush in fruit","type":"fixture/crop/berry/ripe","tags":["crop","plant","perennial","crop:berry","ripe"],"statuses":[],"props":{"yield":2,"yieldType":"item/food/berries","seedType":"item/seed/berry","growHours":2,"regrowType":"fixture/crop/berry/young"}}
- source = actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/handle","on":"impulse/handle","doc":"A bare hand on something with no answer of its own: undefined (meanwhile one only runs a hand over it).","tree":{"undefined":true,"default":[{"op":"log","text":{"en":"You run a hand over {host}.","zh":"你伸手摸了摸{host}。"}}]}},
{"id":"core/open-close","on":"impulse/handle","host":{"type":"fixture","tags":["container"]},"doc":"A hand opens or closes a container; a key locks or unlocks it; a lockpick, worked at a lock, may spring it (and one who sees it knows what it is)."},
{"id":"core/read","on":"impulse/handle","host":{"type":"fixture","tags":["readable"]},"doc":"A hand on something written: it is read.","tree":{"do":[{"op":"say","text":"@line"}]}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/crop/berry/ripe"},"on":"impulse/handle","tree":{"do":[]}}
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

The host receives a `handle` impulse from the player or an instrument. The host decides how to respond. If the player speaks, `say` gives the conversation action.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response.

### Case 1

Host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: you (`actor`, actor/person/player). Same entity: source = actor.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 1 x item/food/berries
- new: 1 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Fishing Rod (`instrument`, item/tool/fishing_rod); actor: you (`actor`, actor/person/player). Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 1 x item/food/berries
- new: 1 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Lockpick (`instrument`, item/tool/lockpick); actor: you (`actor`, actor/person/player). Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 1 x item/food/berries
- new: 1 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.
