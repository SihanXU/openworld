# Get the fairy back to shore

When my fairy lands in water, she should get wet and move back onto land.

Fill in the missing response to `contact/begin` for `tile/water`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: contact/begin {"how":"under"}
- undefined at: core/touch (branches !{"has":{"role":"host","status":"burning"}} → !{"all":[{"param":{"key":"how","cmp":"under"}},{"has":{"role":"host","status":"electrified"}}]} → !{"all":[{"param":{"key":"how","cmp":"under"}},{"is":{"role":"host","sel":{"type":"tile"}}},{"any":[{"has":{"role":"host","status":"wet"}},{"has":{"role":"host","tag":"wet-ground"}}]}]}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"water","type":"tile/water","tags":["water","water-source","conductive","solid","liquid"],"statuses":[],"props":{}}
- other: {"name":"fairy","type":"actor/companion/fairy","tags":["agent","companion","living","airborne","essential","fairy","winged"],"statuses":[],"props":{"level":1,"material":"flesh","hp":10,"maxHp":10,"atk":0,"def":0,"speed":2,"sight":8,"handsRange":2,"companion":"player"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/contact","on":"contact","doc":"Touching is no change unless the host says.","tree":{"do":[]}},
{"id":"core/touch","on":"contact/begin","doc":"Physics of touch: what burns burns what touches it (stepping into fire, a burning thing put down on straw); charged ground shocks what stands on it; wet ground wets it; otherwise no change.","tree":{"if":{"has":{"role":"host","status":"burning"}},"then":{"do":[{"op":"emit","impulse":"element","to":"other","params":{"element":"fire","power":2}}]},"else":{"if":{"all":[{"param":{"key":"how","cmp":"under"}},{"has":{"role":"host","status":"electrified"}}]},"then":{"do":[{"op":"emit","impulse":"element","to":"other","params":{"element":"lightning","power":2}}]},"else":{"if":{"all":[{"param":{"key":"how","cmp":"under"}},{"is":{"role":"host","sel":{"type":"tile"}}},{"any":[{"has":{"role":"host","status":"wet"}},{"has":{"role":"host","tag":"wet-ground"}}]}]},"then":{"do":[{"op":"emit","impulse":"element","to":"other","params":{"element":"water","power":1}}]},"else":{"undefined":true,"default":[]}}}}},
{"id":"spring/soak","on":"contact/begin","host":{"type":"tile","tags":["spring"]},"doc":"A warm spring mends whoever sits in it: a little health as they step in (a splash), and more for as long as they stay.","tree":{"if":{"all":[{"param":{"key":"how","cmp":"under"}},{"is":{"role":"other","sel":{"type":"actor"}}}]},"then":{"do":[{"op":"emit","impulse":"restore","to":"other","params":{"which":"spring","amount":1}},{"op":"vfx","fx":"splash","at":"other"}]}}},
{"id":"lava/burn","on":"contact/begin","host":{"type":"tile","tags":["molten"]},"doc":"Lava burns what lies on it, and goes on burning it.","tree":{"if":{"param":{"key":"how","cmp":"under"}},"then":{"do":[{"op":"emit","impulse":"element","to":"other","params":{"element":"fire","power":6}}]}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"tile/water"},"on":"contact/begin","tree":{"do":[]}}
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

The host and other start, keep, or stop touching. Param how, from the host's side: on (I stand on other), under (other stands on me), in (I am inside other), contains (other is inside me), held (I am in other's hand), holds (other is in my hand), in-region (I stand in the region other: a named area of a map, type region, or a room, region/room, found where cells are walled round and covered), encloses (other stands in me, a region). Only where a stance (ground, air, water) meets a reach: a flyer never touches lava.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: water (`sandbox:3,3,0:floor`, tile/water); other: fairy (`other`, actor/companion/fairy). Parameters: how `under`.

One tick after the event:
- `other` (actor/companion/fairy): gains status wet
- `other` (actor/companion/fairy): stands at 2,4 (was at 3,3)

Twenty ticks after the event the world is the same as at one tick.
