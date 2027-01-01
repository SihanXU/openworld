# Show when the player gets hungry

When my hunger reaches the game's hungry threshold, my character should actually feel hungry.

Fill in the missing response to `threshold/cross` for `actor/person/player`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: threshold/cross {"name":"hungry","prop":"hunger"}
- undefined at: core/break (branches !{"param":{"key":"name","cmp":"broken"}}); while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":[],"props":{"level":1,"material":"flesh","hp":40,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":11,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.waystation":1}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"combat/defeat","on":"threshold/cross","host":{"type":"actor"},"doc":"At no health: the essential (people, the player) go down for a while (as anything essential); the rest break down into what they are made of and spill what they carried (lying still: taken with F), and the one who struck learns from it; a boss tells the story which boss fell (the fogs of its room lift)."},
{"id":"people/death","on":"threshold/cross","host":{"type":"actor/person"},"doc":"A person at no health who is not essential dies (the essential go down): one who struck learns from it, people will talk of it, and they become their body, a container of what they carried.","tree":{"if":{"all":[{"param":{"key":"name","cmp":"broken"}},{"not":{"has":{"role":"host","tag":"essential"}}}]},"then":{"do":[{"op":"emit","impulse":"notify","to":"actor","params":{"what":"defeat","xp":{"prop":"maxHp","of":"host"}}},{"op":"emit","impulse":"notify","to":"story","params":{"what":"topic","value":"death","days":4}},{"op":"vfx","fx":"poof","at":"tileOf:host"},{"op":"log","text":{"en":"{host} dies.","zh":"{host}死了。"}},{"op":"die"}]},"else":"inherit"}},
{"id":"core/threshold","on":"threshold","doc":"Gaining or losing a status, crossing a line: no change unless the host says.","tree":{"do":[]}},
{"id":"core/break","on":"threshold/cross","doc":"Something with durability at none: an essential one goes down (and comes to); one made of something breaks down into it (its makeup × the recovery rate) and spills what it holds; anything else is undefined (meanwhile it is gone).","tree":{"if":{"param":{"key":"name","cmp":"broken"}},"then":{"if":{"has":{"role":"host","tag":"essential"}},"then":{"do":[{"op":"addStatus","status":"down"},{"op":"vfx","fx":"poof","at":"tileOf:host"},{"op":"log","text":{"en":"{host} collapses.","zh":"{host}倒下了。"}}]},"else":{"if":{"makeup":"host"},"then":{"do":[{"op":"vfx","fx":"dust","at":"tileOf:host"},{"op":"log","text":{"en":"{host} breaks.","zh":"{host}碎了。"}},{"op":"breakdown"}]},"else":{"undefined":true,"default":[{"op":"dropContents"},{"op":"destroy"}]}}},"else":{"undefined":true,"default":[]}}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/person/player"},"on":"threshold/cross","tree":{"do":[]}}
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

A prop of the host came to a declared line (param name: broken at hp 0 — for every thing with durability: a person goes down, a tree falls, a rock breaks into its makeup; hungry under six tenths of maxHunger, and back over it with param way "up" — the host gains or loses the status hungry, and hunger falls slowly while it lasts; param prop).

The engine validates the patch, sends each event once and compares the scene with its starting state after one and twenty ticks. Match every listed change and no others. Logs, sounds and visual effects are up to you. Changes marked as the scene's own course happen even with an empty response. Statuses in these scenes do not expire on their own.

### Case 1

Host: you (`host`, actor/person/player). Parameters: name `hungry`, prop `hunger`.

One tick after the event:
- `host` (actor/person/player): gains status hungry

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: you (`host`, actor/person/player; status poisoned). Parameters: name `hungry`, prop `hunger`.

One tick after the event:
- `host` (actor/person/player): gains status hungry

Twenty ticks after the event (against the scene before it):
- `host` (actor/person/player): gains status hungry
- `host` (actor/person/player): hp -2 (the scene's own course)

### Case 3

Host: you (`host`, actor/person/player; status wet). Parameters: name `hungry`, prop `hunger`.

One tick after the event:
- `host` (actor/person/player): gains status hungry
- `n2` (actor/companion/fairy): stands at 3,2 (was at 3,1) (the scene's own course)

Twenty ticks after the event (against the scene before it):
- `host` (actor/person/player): gains status hungry
- `n2` (actor/companion/fairy): stands at 1,3 (was at 3,1) (the scene's own course)
