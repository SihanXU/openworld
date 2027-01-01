# Let villagers wear the gear I offer

If I hand a villager a helmet, I'd like them to put it on. The rest of the gear should go in the right slots too.

Fill in the missing response to `impulse/offered` for `actor/person/villager`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/offered {"wear":true}
- undefined at: core/offered; while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"villager","type":"actor/person/villager","tags":["agent","person","living","talkable","faction:folk"],"statuses":[],"props":{"level":1,"material":"flesh","hp":20,"maxHp":20,"atk":1,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":960,"honesty":1,"bodyType":"fixture/remains/body"}}
- source = instrument = item: {"name":"Helmet","type":"item/armor/helmet","tags":["portable","armor","wearable"],"statuses":[],"props":{"value":19.74,"def":1,"slot":"head","look":"hat.helm"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"people/accept","on":"impulse/offered","host":{"type":"actor/person"},"doc":"A person handed a thing takes it: their own brought back, they let go what they held against the one who took it; a gift, they warm to the giver as its worth says — the kind they like best (their favourite) delights them, +30 once a day — and say what they make of it (one put on them is theirs to wear)."},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/offered","on":"impulse/offered","doc":"Something held out to one with no answer of its own: undefined (the AI answers).","tree":{"undefined":true}},
{"id":"body/rise","on":"impulse/notify","host":{"type":"actor","tags":["essential"]},"doc":"One who has fallen, told by the story to rise (the death screen's choice): one gets up, whole — leaving what one carried bundled where one fell (one's coin loose beside it) and telling the bosses there that one is gone (each is whole again), when one rises at home (but what one wears, the weapon in one's hand and what is important stay with one). Told of a home (a bed slept in, a waypoint woken), one keeps it."}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/person/villager"},"on":"impulse/offered","tree":{"do":[]}}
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

The host is offered an `item`. It can accept by sending `taken` with `into` set to `contents`, or decline.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response.

### Case 1

Host: villager (`host`, actor/person/villager); source: Helmet (`instrument`, item/armor/helmet); actor: you (`actor`, actor/person/player). Parameters: wear `true`. Same entity: source = instrument = item.

One tick after the event:
- `host` (actor/person/villager): wear:head = "instrument"
- `instrument` (item/armor/helmet): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: villager (`host`, actor/person/villager); source: Parrying Dagger (`instrument`, item/armor/parrying_dagger); actor: you (`actor`, actor/person/player). Parameters: wear `true`. Same entity: source = instrument = item.

One tick after the event:
- `instrument` (item/armor/parrying_dagger): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: villager (`host`, actor/person/villager); source: Breastplate (`instrument`, item/armor/breastplate); actor: you (`actor`, actor/person/player). Parameters: wear `true`. Same entity: source = instrument = item.

One tick after the event:
- `host` (actor/person/villager): wear:body = "instrument"
- `instrument` (item/armor/breastplate): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.
