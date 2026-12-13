# villager is sent offered (the thing: Helmet)

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

### Case 1 (`cases/1.json`, the scene of `request.json`)

villager is sent offered (the thing: Helmet)

In the scene: host `target`: villager (actor/person/villager); source `held`: Helmet (item/armor/helmet); actor `actor`: you (actor/person/player).

One tick after the event:
- `host` (actor/person/villager): wear:head = "instrument"
- `instrument` (item/armor/helmet): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

villager is sent offered (the thing: Parrying Dagger)

In the scene: host `target`: villager (actor/person/villager); source `held`: Parrying Dagger (item/armor/parrying_dagger); actor `actor`: you (actor/person/player).

One tick after the event:
- `instrument` (item/armor/parrying_dagger): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

villager is sent offered (the thing: Breastplate)

In the scene: host `target`: villager (actor/person/villager); source `held`: Breastplate (item/armor/breastplate); actor `actor`: you (actor/person/player).

One tick after the event:
- `host` (actor/person/villager): wear:body = "instrument"
- `instrument` (item/armor/breastplate): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.
