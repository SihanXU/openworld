# Remove a candied apple once eaten

When a zombie finishes my candied apple, the apple should be gone.

Fill in the missing response to `impulse/notify` for `item/food/apple/holy_candied_apple`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/notify {"what":"eaten"}
- undefined at: core/notify; while nobody answers: nothing happens
- whose and where: it is the doer's own; no one is near
- host = instrument: {"name":"Candied Apple","type":"item/food/apple/holy_candied_apple","tags":["portable","food","edible","fruit","origin:holy"],"statuses":[],"props":{"value":3,"heal":3,"food":4}}
- actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry","wet"],"props":{"level":1,"material":"flesh","hp":18,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":11,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.hollow":1,"visited.deadford":1,"visited.mine":1,"visited.holy.quarter-6.home-11":1,"visited.pasture":1}}
- source: {"name":"zombie","type":"actor/creature/undead/zombie","tags":["agent","creature","living","faction:wild","undead","rotting","elemental-affinity","nightborn"],"statuses":["wet"],"props":{"level":2,"material":"flesh","hp":38,"maxHp":38,"atk":3,"def":0,"speed":10,"trophy":"item/valuable/earring/gravebell","trophyChance":0.04,"resFire":-50,"rally":8}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"haven/consumed","on":"impulse/notify","host":{"type":"item"},"doc":"A thing told it is used up (handed into the Held Ground's stock): it is gone.","tree":{"if":{"param":{"key":"what","cmp":"consumed"}},"then":{"do":[{"op":"destroy"}]},"else":"inherit"}},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}},
{"id":"core/notify","on":"impulse/notify","doc":"News: noted, nothing changes, unless the host says.","tree":{"undefined":true,"default":[]}},
{"id":"core/receive-item","on":"impulse/receive","host":{"type":"item"},"doc":"Something put on a loose item lies beside it.","tree":{"if":{"none":"item"},"then":"inherit","else":{"do":[{"op":"emit","impulse":"taken","to":"item","params":{"into":"tile","build":{"param":"build"}},"other":"host"},{"op":"log","text":{"en":"You put down {item}.","zh":"你放下了{item}。"}}]}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"item/food/apple/holy_candied_apple"},"on":"impulse/notify","tree":{"do":[]}}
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

News for the host: params what (a key) and value — a topic for the story, the player's stage, a defeat for the one who struck; for people: pay (amount, to the source), give (the item, to the source), surrender, jail (map, x, y, hours), news (deeds), chat, calm; for a watch: report (actor, amount, key), pardon.

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: Candied Apple (`instrument`, item/food/apple/holy_candied_apple); actor: you (`actor`, actor/person/player; status hungry, wet); source: zombie (`source`, actor/creature/undead/zombie; status wet). Parameters: what `eaten`. Same entity: host = instrument.

One tick after the event:
- `instrument` (item/food/apple/holy_candied_apple): is gone (was item/food/apple/holy_candied_apple)

Twenty ticks after the event (against the scene before it):
- `instrument` (item/food/apple/holy_candied_apple): is gone (was item/food/apple/holy_candied_apple)
- `n1` (actor/creature/undead/zombie): is gone (was actor/creature/undead/zombie) (the scene's own course)
- `source` (actor/creature/undead/zombie): is gone (was actor/creature/undead/zombie) (the scene's own course)
