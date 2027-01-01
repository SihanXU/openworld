# Count faith earned at the altar

When the high altar awards me faith, add the amount it reports to my character.

Fill in the missing response to `impulse/notify` for `actor/person/player`. Use the same rule for every replay below. No repository search or self-test is required.

## Game context for the first replay

- event: impulse/notify {"what":"faith","delta":4}
- undefined at: core/notify; while nobody answers: nothing happens
- whose and where: it is nobody's; no one is near
- host = actor: {"name":"you","type":"actor/person/player","tags":["agent","person","living","talkable","faction:folk","essential"],"statuses":["hungry"],"props":{"level":1,"material":"flesh","hp":21,"maxHp":40,"atk":2,"def":0,"speed":2,"sight":7,"perception":10,"hunger":11,"maxHunger":20,"hungerEvery":480,"honesty":1,"bodyType":"fixture/remains/body","visited.summit":1,"visited.lair":1,"visited.whiteveil.church":1}}
- source: {"name":"high altar","type":"fixture/sacred/altar/high","tags":["stone","holy","surface","readable"],"statuses":["prayed"],"props":{"text":"A high altar of white stone. Carved round its foot, many figures in robes lie side by side with their faces covered. Over them: THEY WERE TOLD TO REST YET A LITTLE WHILE.","text_zh":"一座白石砌的高祭坛。坛脚四周刻着许多穿袍子的人，脸盖着，并排躺着。他们上方刻着：他们被吩咐再安息片时。"}}

### Related game rules

These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".

```json
[
{"id":"body/rise","on":"impulse/notify","host":{"type":"actor","tags":["essential"]},"doc":"One who has fallen, told by the story to rise (the death screen's choice): one gets up, whole — leaving what one carried bundled where one fell (one's coin loose beside it) and telling the bosses there that one is gone (each is whole again), when one rises at home (but what one wears, the weapon in one's hand and what is important stay with one). Told of a home (a bed slept in, a waypoint woken), one keeps it."},
{"id":"body/stage","on":"impulse/notify","host":{"type":"actor/person"},"doc":"The story tells a person where it stands (the player's stage): they keep it. Told to step into a pocket place (what = pocket: the Oath-Thorn's Held Ground), they go — or, in it, come back out. Told to mend (what = mend: the Mend skill), they mend by as much; told a price in health (what = price: Blood Rage), they pay it. Told to pay, to hand something over, to give back what is not theirs, to go to the cells; told the news, reminded to chat, told to calm down, called to help."},
{"id":"fishing/news","on":"impulse/notify","host":{"type":"actor/person/player"},"doc":"The optional fishing module owns a configured map's hidden cast, bite, fight and catch; only its actor outcome can grant the selected fish.","tree":{"if":{"param":{"key":"what","cmp":"fishing-cast"}},"then":{"do":[{"op":"fishing/start"}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-step"}},"then":{"do":[{"op":"fishing/step"}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-input"}},"then":{"do":[{"op":"fishing/input"}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-bite"}},"then":{"do":[{"op":"log","text":{"en":"A fish bites! Hold to raise the zone; release to lower it.","zh":"有鱼咬钩了！按住抬高控制区，松开让它下降。"}}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-missed"}},"then":{"do":[{"op":"log","text":{"en":"{param.message}","zh":"{param.messageZh}"}}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-escaped"}},"then":{"do":[{"op":"log","text":{"en":"The fish got away.","zh":"鱼挣脱了。"}}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-land"}},"then":{"do":[{"op":"fishing/land"}]},"else":{"if":{"param":{"key":"what","cmp":"fishing-full"}},"then":{"do":[{"op":"log","text":{"en":"Your pack is too full; the fish got away.","zh":"背包太满，鱼挣脱了。"}}]},"else":"inherit"}}}}}}}}},
{"id":"core/impulse","on":"impulse","doc":"What is done to a thing is undefined unless its nature says (the AI answers).","tree":{"undefined":true}}
]
```

## Writing the patch

Save a JSON rule in `rules/patch/response.json` under `/app`. Start with this shape and replace the description and tree.

```json
{"id":"patch/response","doc":"Describe the interaction in one line","host":{"type":"actor/person/player"},"on":"impulse/notify","tree":{"do":[]}}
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

Host: you (`actor`, actor/person/player; status hungry); source: high altar (`source`, fixture/sacred/altar/high; status prayed). Parameters: what `faith`, delta `4`. Same entity: host = actor.

One tick after the event:
- `actor` (actor/person/player): faith = 4

Twenty ticks after the event the world is the same as at one tick.

### Case 2

Host: you (`actor`, actor/person/player; status hungry); source: altar (`source`, fixture/sacred/altar; status prayed). Parameters: what `faith`, delta `4`. Same entity: host = actor.

One tick after the event:
- `actor` (actor/person/player): faith = 4

Twenty ticks after the event the world is the same as at one tick.
