# Dress the fairy in the gear I hand over

My fairy should be able to wear the cloak I give her. Make sure each piece leaves my hand and goes in the right slot.

Fill in the missing response to `impulse/offered` for `actor/companion/fairy`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/offered {"wear":true}
- undefined at: core/offered; while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"fairy","type":"actor/companion/fairy","tags":["agent","companion","living","airborne","essential","fairy","winged"],"statuses":[],"props":{"level":1,"material":"flesh","hp":10,"maxHp":10,"atk":0,"def":0,"speed":2,"sight":8,"handsRange":2,"companion":"player"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry"],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":11,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.waystation":1}}
- instrument = item = source: {"name":"Red Campaign Cloak","type":"item/clothing/cloak/redmarch_red_campaign_cloak","tags":["portable","wearable","clothing","origin:redmarch"],"statuses":[],"props":{"value":10,"def":1,"slot":"shoulders","look":"cloak.cloak","material":"cloth"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/offered","on":"impulse/offered","doc":"Something held out to one with no answer of its own: undefined (the AI answers).","tree":{"undefined":true}},
{"id":"body/rise","on":"impulse/notify","host":{"type":"actor","tags":["essential"]},"doc":"One who has fallen, told by the story to rise (the death screen's choice): one gets up, whole — leaving what one carried bundled where one fell (one's coin loose beside it) and telling the bosses there that one is gone (each is whole again), when one rises at home (but what one wears, the weapon in one's hand and what is important stay with one). Told of a home (a bed slept in, a waypoint woken), one keeps it."},
{"id":"combat/struck","on":"impulse/strike","host":{"type":"actor"},"doc":"An actor struck takes the blow as anything with durability does — as well as what struck works on what it is made of (; a frozen one shatters under a blunt or earthen blow; one dozing takes the first blow twice over, a sneak strike, and wakes); the one who struck becomes its foe; the element of the blow reaches it."}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/companion/fairy"},"on":"impulse/offered","tree":{"do":[]}}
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

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player; status hungry); instrument: Red Campaign Cloak (`instrument`, item/clothing/cloak/redmarch_red_campaign_cloak). Parameters: wear `true`. Same entity: instrument = item = source.

One tick after the event:
- `host` (actor/companion/fairy): wear:shoulders = "instrument"
- `instrument` (item/clothing/cloak/redmarch_red_campaign_cloak): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player); instrument: Amber Ring (`instrument`, item/valuable/ring/frostfang_amber_ring). Parameters: wear `true`. Same entity: instrument = item = source.

One tick after the event:
- `host` (actor/companion/fairy): wear:ring = "instrument"
- `instrument` (item/valuable/ring/frostfang_amber_ring): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: fairy (`host`, actor/companion/fairy; status wet); actor: you (`actor`, actor/person/player; status hungry, wet); instrument: Riding Boots (`instrument`, item/clothing/boots/redmarch_riding_boots). Parameters: wear `true`. Same entity: instrument = item = source.

One tick after the event:
- `host` (actor/companion/fairy): wear:feet = "instrument"
- `instrument` (item/clothing/boots/redmarch_riding_boots): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.
