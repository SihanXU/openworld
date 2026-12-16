# apple tree in fruit is sent handle from you

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `impulse/handle` whose host is of the type `fixture/orchard/apple_fruiting`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a bare hand on the host: open, read, talk, push, shake — the host says; param say (a talk verb: ask, chat, gift, trade, follow, bribe, rob, steal, unbelief, apologise, pay, jail, persuade, resist, buy with param item …) when one speaks to it, and a say no rule knows is the host's to answer

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

apple tree in fruit is sent handle from you.

The host, apple tree in fruit (`host`, fixture/orchard/apple_fruiting), is sent the impulse `handle` by you (`actor`, actor/person/player).

In the event: host: apple tree in fruit (`host`, fixture/orchard/apple_fruiting); source: you (`actor`, actor/person/player). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/orchard/apple_fruiting): becomes fixture/orchard/apple_tree
- `host` (fixture/orchard/apple_fruiting): gains status stage
- new: 3 x item/food/apple

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

apple tree in fruit is sent handle from Fishing Rod.

The host, apple tree in fruit (`host`, fixture/orchard/apple_fruiting), is sent the impulse `handle` by Fishing Rod (`instrument`, item/tool/fishing_rod), in the chain of events an act of you (`actor`, actor/person/player) started.

In the event: host: apple tree in fruit (`host`, fixture/orchard/apple_fruiting); source: Fishing Rod (`instrument`, item/tool/fishing_rod); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/orchard/apple_fruiting): becomes fixture/orchard/apple_tree
- `host` (fixture/orchard/apple_fruiting): gains status stage
- new: 3 x item/food/apple

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

apple tree in fruit is sent handle from Lockpick.

The host, apple tree in fruit (`host`, fixture/orchard/apple_fruiting), is sent the impulse `handle` by Lockpick (`instrument`, item/tool/lockpick), in the chain of events an act of you (`actor`, actor/person/player) started.

In the event: host: apple tree in fruit (`host`, fixture/orchard/apple_fruiting); source: Lockpick (`instrument`, item/tool/lockpick); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/orchard/apple_fruiting): becomes fixture/orchard/apple_tree
- `host` (fixture/orchard/apple_fruiting): gains status stage
- new: 3 x item/food/apple

Twenty ticks after the event the world is the same as at one tick.
