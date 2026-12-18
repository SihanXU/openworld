# Light a fire with flint and steel

Let me set a wooden chest alight with flint and steel. The fire should keep affecting it as time passes.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `act/use` whose host is of the type `item/tool/flint`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: an actor uses the host (an instrument) on the target; with no instrument the host is the actor's own hands. Roles actor, target, instrument. Params verb, power (atk + the instrument's power), element (the instrument's or the actor's), attack (a blow aimed along the facing).

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Flint and Steel on chest.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Flint and Steel (`instrument`, item/tool/flint), the target is chest (`target`, fixture/container/chest). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Flint and Steel (`instrument`, item/tool/flint); actor: you (`actor`, actor/person/player); target: chest (`target`, fixture/container/chest). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `target` (fixture/container/chest): gains status burning

Twenty ticks after the event (against the scene before it):
- `target` (fixture/container/chest): gains status burning
- `target` (fixture/container/chest): hp = 6

### Case 2 (`cases/2.json`)

you use Flint and Steel on barrel.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Flint and Steel (`instrument`, item/tool/flint), the target is barrel (`target`, fixture/container/barrel). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Flint and Steel (`instrument`, item/tool/flint); actor: you (`actor`, actor/person/player); target: barrel (`target`, fixture/container/barrel). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `target` (fixture/container/barrel): gains status burning

Twenty ticks after the event (against the scene before it):
- new: 1 x item/material/plank
- `target` (fixture/container/barrel): is gone (was fixture/container/barrel)

### Case 3 (`cases/3.json`)

you use Flint and Steel on wood pile.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Flint and Steel (`instrument`, item/tool/flint), the target is wood pile (`target`, fixture/container/woodpile). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Flint and Steel (`instrument`, item/tool/flint); actor: you (`actor`, actor/person/player); target: wood pile (`target`, fixture/container/woodpile). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `target` (fixture/container/woodpile): gains status burning

Twenty ticks after the event (against the scene before it):
- `target` (fixture/container/woodpile): gains status burning
- `target` (fixture/container/woodpile): hp = 4
