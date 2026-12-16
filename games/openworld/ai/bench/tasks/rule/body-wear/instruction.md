# villager is sent offered (the thing: Helmet)

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `impulse/offered` whose host is of the type `actor/person/villager`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: the host (an actor) is handed a thing: item = the thing; accept (emit taken with into contents) or decline.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

villager is sent offered (the thing: Helmet).

The host, villager (`host`, actor/person/villager), is sent the impulse `offered` by Helmet (`instrument`, item/armor/helmet), in the chain of events an act of you (`actor`, actor/person/player) started; the thing it is about (item): Helmet (`instrument`, item/armor/helmet). Params: wear `true`.

In the event: host: villager (`host`, actor/person/villager); source: Helmet (`instrument`, item/armor/helmet); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/person/villager): wear:head = "instrument"
- `instrument` (item/armor/helmet): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

villager is sent offered (the thing: Parrying Dagger).

The host, villager (`host`, actor/person/villager), is sent the impulse `offered` by Parrying Dagger (`instrument`, item/armor/parrying_dagger), in the chain of events an act of you (`actor`, actor/person/player) started; the thing it is about (item): Parrying Dagger (`instrument`, item/armor/parrying_dagger). Params: wear `true`.

In the event: host: villager (`host`, actor/person/villager); source: Parrying Dagger (`instrument`, item/armor/parrying_dagger); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/armor/parrying_dagger): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

villager is sent offered (the thing: Breastplate).

The host, villager (`host`, actor/person/villager), is sent the impulse `offered` by Breastplate (`instrument`, item/armor/breastplate), in the chain of events an act of you (`actor`, actor/person/player) started; the thing it is about (item): Breastplate (`instrument`, item/armor/breastplate). Params: wear `true`.

In the event: host: villager (`host`, actor/person/villager); source: Breastplate (`instrument`, item/armor/breastplate); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/person/villager): wear:body = "instrument"
- `instrument` (item/armor/breastplate): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.
