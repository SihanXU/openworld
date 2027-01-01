# Feed wheat seedlings with ash

When I scatter ash on a wheat sprout, count it as fertilizer and raise the yield.

Fill in the missing response to `impulse/coat` for `fixture/crop/wheat/sprout`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/coat {"substance":"ash"}
- undefined at: core/coat (branches !{"all":[{"param":{"key":"substance","cmp":"oil"}},{"not":{"has":{"role":"host","tag":"water"}}}]}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"wheat sprout","type":"fixture/crop/wheat/sprout","tags":["crop","plant","crop:grain","growing"],"statuses":["stage"],"props":{"yield":2,"yieldType":"item/material/wheat","seedType":"item/seed/wheat","growHours":2,"mapAliases":"wheat 小麦 麦子 麦田"}}
- source = instrument: {"name":"Ash","type":"item/material/ash","tags":["portable","material","burnt","powder"],"statuses":[],"props":{"value":0.5}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/coat","on":"impulse/coat","doc":"Oil coats whatever is not water.","tree":{"if":{"all":[{"param":{"key":"substance","cmp":"oil"}},{"not":{"has":{"role":"host","tag":"water"}}}]},"then":{"do":[{"op":"addStatus","status":"oiled"},{"op":"vfx","fx":"splash"}]},"else":{"undefined":true}}},
{"id":"core/receive-surface","on":"impulse/receive","host":{"type":"fixture","tags":["surface"]},"doc":"A table, counter, bench or altar takes what is set on it (it lies on that tile).","tree":{"if":{"none":"item"},"then":"inherit","else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"tile","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You set {item} on {host}.","zh":"你把{item}放在了{host}上。"}}]}}},
{"id":"core/receive-store","on":"impulse/receive","host":{"type":"fixture","tags":["container"]},"doc":"An open container takes what is put in it, up to its capacity — the capacity is its slots, not its things: a slot holds a stack of one kind (what a kind already there takes no new slot, so a stack with room still takes one more); a closed one takes nothing.","tree":{"if":{"none":"item"},"then":"inherit","else":{"if":{"has":{"role":"host","status":"open"}},"then":{"if":{"count":{"role":"host","in":"contents","stacks":true,"adding":"item","cmp":{"gt":{"prop":"capacity","of":"host"}}}},"then":{"do":[{"op":"say","text":{"en":"It is full.","zh":"已经装满了。"},"who":"actor"}]},"else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"contents","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You put {item} into {host}.","zh":"你把{item}放进了{host}。"}}]}},"else":{"do":[{"op":"say","text":{"en":"It is closed.","zh":"它是关着的。"},"who":"actor"}]}}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"fixture/crop/wheat/sprout"},"on":"impulse/coat","tree":{"do":[]}}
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

The host is coated with the substance named by the `substance` parameter.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response.

### Case 1

Host: wheat sprout (`host`, fixture/crop/wheat/sprout; status stage); source: Ash (`instrument`, item/material/ash); actor: you (`actor`, actor/person/player). Parameters: substance `ash`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/wheat/sprout): gains status fertilized
- `host` (fixture/crop/wheat/sprout): yield = 3

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: wheat sprout (`host`, fixture/crop/wheat/sprout; status stage); source: Fertilizer (`instrument`, item/material/fertilizer); actor: you (`actor`, actor/person/player). Parameters: substance `fertilizer`. Same entity: source = instrument.

One tick after the event:
- `host` (fixture/crop/wheat/sprout): gains status fertilized
- `host` (fixture/crop/wheat/sprout): yield = 3

Twenty ticks after the event the world is the same as at one tick.
