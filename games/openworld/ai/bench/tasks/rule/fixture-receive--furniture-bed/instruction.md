# Set a belonging down by the bed

If I put something down at the bed, move it out of my hand onto the tile and keep track of who owns it.

Fill in the missing response to `impulse/receive` for `fixture/furniture/bed`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/receive
- undefined at: core/receive; while nobody answers: [{"op":"log","text":{"en":"There is no room there.","zh":"那里放不下。"}}]
- whose and where: it is nobody's; no one is near
- host: {"name":"bed","type":"fixture/furniture/bed","tags":["wooden","flammable","cloth","portable"],"statuses":[],"props":{"handsRange":0}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry"],"props":{"level":1,"material":"flesh","hp":21,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":10,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.lair":1,"visited.whiteveil.church":1,"faith":4,"visited.nailgate.chapel":1,"karma":-12,"visited.nailgate":1,"visited.redmarch.warwick-camp":1,"visited.altar.candlecrest.home-7":1}}
- instrument = item = source: {"name":"Horsehair Rope","type":"item/tool/rope/redmarch_horsehair_rope","tags":["portable","tool","flammable","fiber","origin:redmarch"],"statuses":[],"props":{"value":6}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/receive","on":"impulse/receive","doc":"Something put on a thing with no answer of its own: there is no room there.","tree":{"undefined":true,"default":[{"op":"log","text":{"en":"There is no room there.","zh":"那里放不下。"}}]}},
{"id":"core/receive-surface","on":"impulse/receive","host":{"type":"fixture","tags":["surface"]},"doc":"A table, counter, bench or altar takes what is set on it (it lies on that tile).","tree":{"if":{"none":"item"},"then":"inherit","else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"tile","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You set {item} on {host}.","zh":"你把{item}放在了{host}上。"}}]}}},
{"id":"core/receive-store","on":"impulse/receive","host":{"type":"fixture","tags":["container"]},"doc":"An open container takes what is put in it, up to its capacity — the capacity is its slots, not its things: a slot holds a stack of one kind (what a kind already there takes no new slot, so a stack with room still takes one more); a closed one takes nothing.","tree":{"if":{"none":"item"},"then":"inherit","else":{"if":{"has":{"role":"host","status":"open"}},"then":{"if":{"count":{"role":"host","in":"contents","stacks":true,"adding":"item","cmp":{"gt":{"prop":"capacity","of":"host"}}}},"then":{"do":[{"op":"say","text":{"en":"It is full.","zh":"已经装满了。"},"who":"actor"}]},"else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"contents","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You put {item} into {host}.","zh":"你把{item}放进了{host}。"}}]}},"else":{"do":[{"op":"say","text":{"en":"It is closed.","zh":"它是关着的。"},"who":"actor"}]}}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/furniture/bed"},"on":"impulse/receive","tree":{"do":[]}}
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

Something is put on or into the host: item = the thing. The host decides: take it (emit taken to the item with into) or refuse.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Horsehair Rope (`instrument`, item/tool/rope/redmarch_horsehair_rope). Same entity: instrument = item = source.

One tick after the event:
- `instrument` (item/tool/rope/redmarch_horsehair_rope): moves from hand:actor to tile
- `instrument` (item/tool/rope/redmarch_horsehair_rope): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Reed Rope (`instrument`, item/tool/rope/palefen_reed_rope). Same entity: instrument = item = source.

One tick after the event:
- `instrument` (item/tool/rope/palefen_reed_rope): moves from hand:actor to tile
- `instrument` (item/tool/rope/palefen_reed_rope): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Chaff Bread (`instrument`, item/food/bread/tithe_chaff_bread). Same entity: instrument = item = source.

One tick after the event:
- `instrument` (item/food/bread/tithe_chaff_bread): moves from hand:actor to tile
- `instrument` (item/food/bread/tithe_chaff_bread): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.
