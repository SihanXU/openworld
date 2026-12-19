# Catch the fairy in a web

When a cobweb sticks to my fairy companion, I want her to get the webbed status.

Fill in the missing response to `impulse/coat` for `actor/companion/fairy`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/coat {"substance":"webbed"}
- undefined at: core/coat (branches !{"all":[{"param":{"key":"substance","cmp":"oil"}},{"not":{"has":{"role":"host","tag":"water"}}}]}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"fairy","type":"actor/companion/fairy","tags":["agent","companion","living","airborne","essential","fairy","winged"],"statuses":[],"props":{"level":1,"material":"flesh","hp":10,"maxHp":10,"atk":0,"def":0,"speed":2,"sight":8,"handsRange":2,"companion":"player"}}
- source: {"name":"cobweb","type":"fixture/nature/web","tags":["web","sticky","flammable"],"statuses":["stage"],"props":{"maxHp":2,"hp":2}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"body/fireproof","on":"impulse/coat","host":{"type":"actor"},"doc":"The fireproof draught's coat: fire does a quarter of its harm for five minutes.","tree":{"if":{"param":{"key":"substance","cmp":"fireproof"}},"then":{"do":[{"op":"addStatus","status":"fireproof","duration":3000},{"op":"vfx","fx":"sparkle"},{"op":"log","text":{"en":"A cool calm spreads under your skin: fire will hardly touch you now.","zh":"一股清凉在皮肤下散开：火现在几乎伤不到你了。"}}]},"else":"inherit"}},
{"id":"body/antidote","on":"impulse/coat","host":{"type":"actor"},"doc":"The antidote's coat: poison is gone, and the body mends 4.","tree":{"if":{"param":{"key":"substance","cmp":"antidote"}},"then":{"do":[{"op":"removeStatus","status":"poisoned"},{"op":"heal","amount":4},{"op":"vfx","fx":"heal"}]},"else":"inherit"}},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/coat","on":"impulse/coat","doc":"Oil coats whatever is not water.","tree":{"if":{"all":[{"param":{"key":"substance","cmp":"oil"}},{"not":{"has":{"role":"host","tag":"water"}}}]},"then":{"do":[{"op":"addStatus","status":"oiled"},{"op":"vfx","fx":"splash"}]},"else":{"undefined":true}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/companion/fairy"},"on":"impulse/coat","tree":{"do":[]}}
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

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: fairy (`host`, actor/companion/fairy); source: cobweb (`source`, fixture/nature/web; status stage). Parameters: substance `webbed`.

One tick after the event:
- `host` (actor/companion/fairy): gains status webbed

Twenty ticks after the event (against the scene before it):
- `host` (actor/companion/fairy): gains status webbed
- `n3` (actor/person/player): hp -2 (the scene's own course)
