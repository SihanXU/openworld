# Spill the contents of a burned chest

When a chest burns up, let its contents fall onto the ground so I can recover them.

Fill in the missing response to `time/timer` for `fixture/container/chest`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: time/timer {"status":"burning","at":5635}
- undefined at: core/stage; while nobody answers: [{"op":"grow"}]
- whose and where: it is nobody's; no one is near
- host: {"name":"chest","type":"fixture/container/chest","tags":["container","wooden","flammable","portable","larder"],"statuses":[],"props":{"capacity":12,"material":"wood","maxHp":8,"hp":3,"stock":"item/food/bread*2|item/food/apple*1"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry","burning"],"props":{"level":1,"material":"flesh","hp":32,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":11,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.waystation":1,"visited.meadow.elder":1,"karma":-16}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/time","on":"time","doc":"Time passing is no change unless the host says.","tree":{"do":[]}},
{"id":"core/stage","on":"time/timer","doc":"A clock running out: a thing in a stage whose clock it is becomes what its stage says next (a stump a tree, a sprout a young plant, thin ice water; a hen lays); for anything else, no change.","tree":{"undefined":true,"default":[{"op":"grow"}]}},
{"id":"farm/growth","on":"time/timer","host":{"type":"fixture","tags":["crop","growing"]},"doc":"A watered crop grows on its own stage clock. Retained water carries a sprout through the next stage; the final stage spends all water, including before a perennial grows back.","tree":{"if":{"all":[{"param":{"key":"status","cmp":"stage"}},{"has":{"role":"host","status":"watered"}},{"outdoors":true}]},"then":{"if":{"all":[{"has":{"role":"host","status":"irrigated"}},{"not":{"has":{"role":"host","tag":"ripening"}}}]},"then":{"do":[{"op":"removeStatus","status":"irrigated"},{"op":"grow"}]},"else":{"do":[{"op":"grow"},{"op":"removeStatus","status":"watered"},{"op":"removeStatus","status":"irrigated"}]}},"else":"inherit"}},
{"id":"store/morning","on":"time/period","host":{"type":"fixture/container","tags":["larder"]},"doc":"Each morning a household's larder has its provisions again (its `stock`): what its people's work brings in.","tree":{"if":{"param":{"key":"name","cmp":"morning"}},"then":{"do":[{"op":"restock"}]},"else":"inherit"}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/container/chest"},"on":"time/timer","tree":{"do":[]}}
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

Host: chest (`host`, fixture/container/chest); actor: you (`actor`, actor/person/player; status hungry, burning). Parameters: status `burning`, at `5635`.

One tick after the event:
- `c1` (item/food/bread): moves from inside:host to tile
- `c2` (item/food/bread): moves from inside:host to tile
- `c3` (item/food/apple): moves from inside:host to tile
- `host` (fixture/container/chest): is gone (was fixture/container/chest)
- new: 1 x item/material/ash

Twenty ticks after the event (against the scene before it):
- `actor` (actor/person/player): hp -3 (the scene's own course)
- `c1` (item/food/bread): moves from inside:host to tile
- `c2` (item/food/bread): moves from inside:host to tile
- `c3` (item/food/apple): moves from inside:host to tile
- `host` (fixture/container/chest): is gone (was fixture/container/chest)
- new: 1 x item/material/ash
