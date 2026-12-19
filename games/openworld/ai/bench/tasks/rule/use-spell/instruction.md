# Set the storehouse alight with Emberheart

When I cast Emberheart at the storehouse, the flames should catch and leave it burning.

Fill in the missing response to `act/use` for `item/weapon/magic/staff/emberheart`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: act/use {"verb":"use","power":35,"element":"fire"}
- undefined at: use/weapon (branches !{"any":[{"all":[{"same":["actor","target"]},{"not":{"param":{"key":"attack","cmp":true}}}]},{"all":[{"is":{"role":"target","sel":{"type":"actor/person"}}},{"not":{"has":{"role":"actor","status":"drawn"}}}]}]} → {"any":[{"is":{"role":"host","sel":{"props":{"element":"fire"}}}},{"is":{"role":"host","sel":{"props":{"element":"water"}}}},{"is":{"role":"host","sel":{"props":{"element":"ice"}}}},{"is":{"role":"host","sel":{"props":{"element":"lightning"}}}},{"is":{"role":"host","sel":{"props":{"element":"wind"}}}},{"is":{"role":"host","sel":{"props":{"element":"earth"}}}}]}); while nobody answers: [{"op":"emit","impulse":"strike","to":"target","params":{"power":{"param":"power"},"element":{"param":"element"},"edge":"blunt","bleed":{"param":"bleed"},"drain":{"param":"drain"},"afflict":{"param":"afflict"},"afflictFor":{"param":"afflictFor"},"ends":{"param":"ends"}}}]
- whose and where: it is the doer's own; no one is near
- host = instrument: {"name":"Emberheart","type":"item/weapon/magic/staff/emberheart","tags":["portable","weapon","wearable","magical","focus","arcane","profession:mage","quality:legendary","legend","element:fire"],"statuses":[],"props":{"slot":"weapon","value":45,"power":33,"range":5,"level":10,"relic":"emberheart","element":"fire"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}
- target: {"name":"storehouse","type":"fixture/container/storehouse","tags":["container","wooden","flammable"],"statuses":[],"props":{"capacity":40,"material":"wood"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"use/wear","on":"act/use","host":{"tags":["wearable"]},"doc":"Something one wears, used on someone (oneself, or another): it is put on them.","tree":{"if":{"param":{"key":"attack","cmp":true}},"then":"inherit","else":{"if":{"same":["actor","target"]},"then":{"if":{"worn":"host"},"then":{"if":{"has":{"role":"host","tag":"weapon"}},"then":{"do":[{"op":"emit","impulse":"offered","to":"target","params":{"wear":true},"item":"host"}],"label":{"en":"Put away {instrument}","zh":"收起{instrument}"}},"else":{"do":[{"op":"emit","impulse":"offered","to":"target","params":{"wear":true},"item":"host"}],"label":{"en":"Take off {instrument}","zh":"脱下{instrument}"}}},"else":{"if":{"has":{"role":"host","tag":"weapon"}},"then":{"do":[{"op":"emit","impulse":"offered","to":"target","params":{"wear":true},"item":"host"}],"label":{"en":"Wield {instrument}","zh":"装备{instrument}"}},"else":{"do":[{"op":"emit","impulse":"offered","to":"target","params":{"wear":true},"item":"host"}],"label":{"en":"Put on {instrument}","zh":"穿上{instrument}"}}}},"else":{"if":{"all":[{"is":{"role":"target","sel":{"type":"actor"}}},{"not":{"has":{"role":"host","tag":"weapon"}}}]},"then":{"do":[{"op":"emit","impulse":"offered","to":"target","params":{"wear":true},"item":"host"}],"label":{"en":"Put {instrument} on {target}","zh":"给{target}穿上{instrument}"}},"else":"inherit"}}}},
{"id":"use/weapon","on":"act/use","host":{"type":"item/weapon"},"doc":"A weapon used on something strikes it — on a person only with it drawn.","tree":{"if":{"any":[{"all":[{"same":["actor","target"]},{"not":{"param":{"key":"attack","cmp":true}}}]},{"all":[{"is":{"role":"target","sel":{"type":"actor/person"}}},{"not":{"has":{"role":"actor","status":"drawn"}}}]}]},"then":"inherit","else":{"if":{"any":[{"is":{"role":"host","sel":{"props":{"element":"fire"}}}},{"is":{"role":"host","sel":{"props":{"element":"water"}}}},{"is":{"role":"host","sel":{"props":{"element":"ice"}}}},{"is":{"role":"host","sel":{"props":{"element":"lightning"}}}},{"is":{"role":"host","sel":{"props":{"element":"wind"}}}},{"is":{"role":"host","sel":{"props":{"element":"earth"}}}}]},"then":{"undefined":true,"default":[{"op":"emit","impulse":"strike","to":"target","params":{"power":{"param":"power"},"element":{"param":"element"},"edge":"blunt","bleed":{"param":"bleed"},"drain":{"param":"drain"},"afflict":{"param":"afflict"},"afflictFor":{"param":"afflictFor"},"ends":{"param":"ends"}}}]},"else":{"do":[{"op":"emit","impulse":"strike","to":"target","params":{"power":{"param":"power"},"element":{"param":"element"},"edge":"blunt","bleed":{"param":"bleed"},"drain":{"param":"drain"},"afflict":{"param":"afflict"},"afflictFor":{"param":"afflictFor"},"ends":{"param":"ends"}}}]}}}},
{"id":"core/use","on":"act/use","doc":"Using a thing on something its nature says nothing about: the bare body used on anything is a blow (Minecraft's fist), and so is anything swung; on a place of the overworld it is out of reach; on a creature it is held out to it (the creature answers: offered). On anything else it is the player's experiment: undefined (the AI answers)."},
{"id":"people/plant","on":"act/put","host":{"type":"item","tags":["portable"]},"doc":"A thing put on a person by one sneaking (G) goes into their pocket unasked: a hand in a pocket, seen or not.","tree":{"if":{"all":[{"is":{"role":"target","sel":{"type":"actor/person"}}},{"has":{"role":"actor","status":"sneaking"}},{"not":{"same":["actor","target"]}},{"not":{"has":{"role":"host","tag":"bound"}}}]},"then":{"do":[{"op":"move","to":"target","into":"contents"}]},"else":"inherit"}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"item/weapon/magic/staff/emberheart"},"on":"act/use","tree":{"do":[]}}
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

An actor uses the host (an instrument) on the target; with no instrument the host is the actor's own hands. Roles actor, target, instrument. Params verb, power (atk + the instrument's power), element (the instrument's or the actor's), attack (a blow aimed along the facing).

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response.

### Case 1

Host: Emberheart (`instrument`, item/weapon/magic/staff/emberheart); actor: you (`actor`, actor/person/player); target: storehouse (`target`, fixture/container/storehouse). Parameters: verb `use`, power `35`, element `fire`. Same entity: host = instrument.

One tick after the event:
- `target` (fixture/container/storehouse): gains status burning

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: Emberheart (`instrument`, item/weapon/magic/staff/emberheart); actor: you (`actor`, actor/person/player); target: long table (`target`, fixture/furniture/table/long). Parameters: verb `use`, power `35`, element `fire`. Same entity: host = instrument.

One tick after the event:
- `target` (fixture/furniture/table/long): gains status burning

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: Emberheart (`instrument`, item/weapon/magic/staff/emberheart); actor: you (`actor`, actor/person/player); target: chair (`target`, fixture/furniture/chair). Parameters: verb `use`, power `35`, element `fire`. Same entity: host = instrument.

One tick after the event:
- `target` (fixture/furniture/chair): gains status burning

Twenty ticks after the event the world is the same as at one tick.
