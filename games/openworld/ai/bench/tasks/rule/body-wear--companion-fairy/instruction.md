# Dress the fairy in the gear I hand over

My fairy should be able to wear the cloak I give her. Make sure each piece leaves my hand and goes in the right slot.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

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
