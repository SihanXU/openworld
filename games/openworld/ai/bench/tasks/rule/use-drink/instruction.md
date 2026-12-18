# Use up a bottle of wine

When I use a bottle of wine on a villager, that bottle should be used up.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `act/use` whose host is of the type `item/food/wine`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: an actor uses the host (an instrument) on the target; with no instrument the host is the actor's own hands. Roles actor, target, instrument. Params verb, power (atk + the instrument's power), element (the instrument's or the actor's), attack (a blow aimed along the facing).

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Wine Bottle on villager.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Wine Bottle (`instrument`, item/food/wine), the target is villager (`target`, actor/person/villager). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Wine Bottle (`instrument`, item/food/wine); actor: you (`actor`, actor/person/player); target: villager (`target`, actor/person/villager). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/food/wine): is gone (was item/food/wine)

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you use Wine Bottle on you.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Wine Bottle (`instrument`, item/food/wine), the target is you (`actor`, actor/person/player). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Wine Bottle (`instrument`, item/food/wine); actor: you (`actor`, actor/person/player). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/food/wine): is gone (was item/food/wine)

Twenty ticks after the event the world is the same as at one tick.
