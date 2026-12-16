# berry bush in fruit is sent strike (cut) from Sickle

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `impulse/strike` whose host is of the type `fixture/crop/berry/ripe`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a blow or a tool's work: params power, edge (cut | blunt | pierce | dig), element (optional); the instrument role says what struck (an axe, a hoe)

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

berry bush in fruit is sent strike (cut) from Sickle.

The host, berry bush in fruit (`host`, fixture/crop/berry/ripe), is sent the impulse `strike` by Sickle (`instrument`, item/tool/sickle), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `4`, edge `cut`.

In the event: host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Sickle (`instrument`, item/tool/sickle); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 2 x item/food/berries
- new: 2 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

berry bush in fruit is sent strike (cut) from Barley Sickle.

The host, berry bush in fruit (`host`, fixture/crop/berry/ripe), is sent the impulse `strike` by Barley Sickle (`instrument`, item/tool/sickle/tithe_barley_sickle), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `4`, edge `cut`.

In the event: host: berry bush in fruit (`host`, fixture/crop/berry/ripe); source: Barley Sickle (`instrument`, item/tool/sickle/tithe_barley_sickle); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/crop/berry/ripe): becomes fixture/crop/berry/young
- `host` (fixture/crop/berry/ripe): gains status stage
- `host` (fixture/crop/berry/ripe): yield = 2
- new: 2 x item/food/berries
- new: 2 x item/seed/berry

Twenty ticks after the event the world is the same as at one tick.
