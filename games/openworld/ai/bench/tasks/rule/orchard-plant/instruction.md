# Plant an apple seedling

When I set a seedling on grass, I want it to take root there as a growing apple sapling.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `act/use` whose host is of the type `item/seed/apple`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: an actor uses the host (an instrument) on the target; with no instrument the host is the actor's own hands. Roles actor, target, instrument. Params verb, power (atk + the instrument's power), element (the instrument's or the actor's), attack (a blow aimed along the facing).

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Apple Seedling on grass.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Apple Seedling (`instrument`, item/seed/apple), the target is grass (`sandbox:3,2,0:floor`, tile/grass). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Apple Seedling (`instrument`, item/seed/apple); actor: you (`actor`, actor/person/player); target: grass (`sandbox:3,2,0:floor`, tile/grass). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/seed/apple): becomes fixture/orchard/apple_sapling
- `instrument` (item/seed/apple): gains status stage
- `instrument` (item/seed/apple): moves from hand:actor to tile
- `instrument` (item/seed/apple): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you use Apple Seedling on dirt.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Apple Seedling (`instrument`, item/seed/apple), the target is dirt (`sandbox:3,2,0:floor`, tile/dirt). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Apple Seedling (`instrument`, item/seed/apple); actor: you (`actor`, actor/person/player); target: dirt (`sandbox:3,2,0:floor`, tile/dirt). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/seed/apple): becomes fixture/orchard/apple_sapling
- `instrument` (item/seed/apple): gains status stage
- `instrument` (item/seed/apple): moves from hand:actor to tile
- `instrument` (item/seed/apple): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

you use Apple Seedling on sand.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Apple Seedling (`instrument`, item/seed/apple), the target is sand (`sandbox:3,2,0:floor`, tile/sand). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Apple Seedling (`instrument`, item/seed/apple); actor: you (`actor`, actor/person/player); target: sand (`sandbox:3,2,0:floor`, tile/sand). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/seed/apple): becomes fixture/orchard/apple_sapling
- `instrument` (item/seed/apple): gains status stage
- `instrument` (item/seed/apple): moves from hand:actor to tile
- `instrument` (item/seed/apple): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.
