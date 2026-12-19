# Make cheese at the campfire

Let me turn a bucket of milk into two pieces of cheese at a campfire. I want the empty bucket back.

Fill in the missing response to `act/use` for `item/vessel/bucket/milk`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: act/use {"verb":"use","power":2}
- undefined at: core/use (branches !{"none":"instrument"} → !{"is":{"role":"target","sel":{"type":"site"}}} → !{"param":{"key":"attack","cmp":true}} → !{"all":[{"is":{"role":"target","sel":{"type":"actor/creature"}}},{"not":{"same":["actor","target"]}}]}); while nobody answers: [{"op":"log","text":{"en":"Nothing happens.","zh":"什么也没有发生。"}}]
- whose and where: it is the doer's own; no one is near
- host = instrument: {"name":"Bucket of Milk","type":"item/vessel/bucket/milk","tags":["portable","vessel","wooden","liquid","drinkable"],"statuses":[],"props":{"value":20,"food":4,"heal":3,"emptyType":"item/vessel/bucket/empty"}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":20,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body"}}
- target: {"name":"campfire","type":"fixture/light/campfire","tags":["lightable","cookware"],"statuses":["lit"],"props":{"material":"stone","maxHp":6,"hp":6}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"use/drink","on":"act/use","host":{"tags":["drinkable"]},"doc":"A drink used on oneself, or on another living thing, heals them.","tree":{"if":{"same":["actor","target"]},"then":{"do":[{"op":"emit","impulse":"restore","to":"actor","params":{"which":"hp","amount":{"prop":"heal","of":"host","add":1}}},{"op":"vfx","fx":"heal","at":"actor"},{"op":"log","text":{"en":"You drink {host}.","zh":"你喝下了{host}。"}},{"op":"destroy"}],"confirm":{"en":"Drink {instrument}?","zh":"要喝掉{instrument}吗？"},"label":{"en":"Drink {instrument}","zh":"喝掉{instrument}"}},"else":{"if":{"is":{"role":"target","sel":{"type":"actor"}}},"then":{"do":[{"op":"emit","impulse":"restore","to":"target","params":{"which":"hp","amount":{"prop":"heal","of":"host","add":1}}},{"op":"vfx","fx":"heal","at":"target"},{"op":"log","text":{"en":"You give {target} {host}.","zh":"你给{target}喝下了{host}。"}},{"op":"destroy"}],"label":{"en":"Give {instrument} to {target} to drink","zh":"给{target}喝{instrument}"}},"else":"inherit"}}},
{"id":"use/drink-vessel","on":"act/use","host":{"type":"item/vessel","tags":["drinkable"]},"doc":"A drink carried in a vessel (a bucket of milk), drunk by oneself or given to another: it heals and feeds them, and the vessel is left empty."},
{"id":"core/use","on":"act/use","doc":"Using a thing on something its nature says nothing about: the bare body used on anything is a blow (Minecraft's fist), and so is anything swung; on a place of the overworld it is out of reach; on a creature it is held out to it (the creature answers: offered). On anything else it is the player's experiment: undefined (the AI answers)."},
{"id":"people/plant","on":"act/put","host":{"type":"item","tags":["portable"]},"doc":"A thing put on a person by one sneaking (G) goes into their pocket unasked: a hand in a pocket, seen or not.","tree":{"if":{"all":[{"is":{"role":"target","sel":{"type":"actor/person"}}},{"has":{"role":"actor","status":"sneaking"}},{"not":{"same":["actor","target"]}},{"not":{"has":{"role":"host","tag":"bound"}}}]},"then":{"do":[{"op":"move","to":"target","into":"contents"}]},"else":"inherit"}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"item/vessel/bucket/milk"},"on":"act/use","tree":{"do":[]}}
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

Host: Bucket of Milk (`instrument`, item/vessel/bucket/milk); actor: you (`actor`, actor/person/player); target: campfire (`target`, fixture/light/campfire; status lit). Parameters: verb `use`, power `2`. Same entity: host = instrument.

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: Bucket of Milk (`instrument`, item/vessel/bucket/milk); actor: you (`actor`, actor/person/player); target: brazier (`target`, fixture/light/brazier; status lit). Parameters: verb `use`, power `2`. Same entity: host = instrument.

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.

### Case 3

Host: Bucket of Milk (`instrument`, item/vessel/bucket/milk); actor: you (`actor`, actor/person/player); target: fireplace (`target`, fixture/light/fireplace; status lit). Parameters: verb `use`, power `2`. Same entity: host = instrument.

One tick after the event:
- `instrument` (item/vessel/bucket/milk): becomes item/vessel/bucket/empty
- new: 2 x item/food/cheese

Twenty ticks after the event the world is the same as at one tick.
