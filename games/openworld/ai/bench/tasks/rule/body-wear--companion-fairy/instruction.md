# fairy is sent offered (the thing: Red Campaign Cloak)

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `impulse/offered` whose host is of the type `actor/companion/fairy`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: the host (an actor) is handed a thing: item = the thing; accept (emit taken with into contents) or decline.

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

fairy is sent offered (the thing: Red Campaign Cloak).

The host, fairy (`host`, actor/companion/fairy), is sent the impulse `offered` by Red Campaign Cloak (`instrument`, item/clothing/cloak/redmarch_red_campaign_cloak), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started; the thing it is about (item): Red Campaign Cloak (`instrument`, item/clothing/cloak/redmarch_red_campaign_cloak). Params: wear `true`.

In the event: host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player; status hungry); instrument: Red Campaign Cloak (`instrument`, item/clothing/cloak/redmarch_red_campaign_cloak). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): wear:shoulders = "instrument"
- `instrument` (item/clothing/cloak/redmarch_red_campaign_cloak): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

fairy is sent offered (the thing: Amber Ring).

The host, fairy (`host`, actor/companion/fairy), is sent the impulse `offered` by Amber Ring (`instrument`, item/valuable/ring/frostfang_amber_ring), in the chain of events an act of you (`actor`, actor/person/player) started; the thing it is about (item): Amber Ring (`instrument`, item/valuable/ring/frostfang_amber_ring). Params: wear `true`.

In the event: host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player); instrument: Amber Ring (`instrument`, item/valuable/ring/frostfang_amber_ring). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): wear:ring = "instrument"
- `instrument` (item/valuable/ring/frostfang_amber_ring): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

fairy is sent offered (the thing: Riding Boots).

The host, fairy (`host`, actor/companion/fairy; status wet), is sent the impulse `offered` by Riding Boots (`instrument`, item/clothing/boots/redmarch_riding_boots), in the chain of events an act of you (`actor`, actor/person/player; status hungry, wet) started; the thing it is about (item): Riding Boots (`instrument`, item/clothing/boots/redmarch_riding_boots). Params: wear `true`.

In the event: host: fairy (`host`, actor/companion/fairy; status wet); actor: you (`actor`, actor/person/player; status hungry, wet); instrument: Riding Boots (`instrument`, item/clothing/boots/redmarch_riding_boots). The scene holds 6 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): wear:feet = "instrument"
- `instrument` (item/clothing/boots/redmarch_riding_boots): moves from hand:actor to inside:host

Twenty ticks after the event the world is the same as at one tick.
