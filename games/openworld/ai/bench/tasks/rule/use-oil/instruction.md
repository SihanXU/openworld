# Pour oil over a chest

When I pour a bucket of oil on a chest, leave it coated in oil and give me back the empty bucket.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `act/use` whose host is of the type `item/vessel/bucket/oil`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: an actor uses the host (an instrument) on the target; with no instrument the host is the actor's own hands. Roles actor, target, instrument. Params verb, power (atk + the instrument's power), element (the instrument's or the actor's), attack (a blow aimed along the facing).

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you use Oil Bucket on chest.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Oil Bucket (`instrument`, item/vessel/bucket/oil), the target is chest (`target`, fixture/container/chest). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Oil Bucket (`instrument`, item/vessel/bucket/oil); actor: you (`actor`, actor/person/player); target: chest (`target`, fixture/container/chest). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/vessel/bucket/oil): becomes item/vessel/bucket/empty
- `target` (fixture/container/chest): gains status oiled

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you use Oil Bucket on barrel.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Oil Bucket (`instrument`, item/vessel/bucket/oil), the target is barrel (`target`, fixture/container/barrel). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Oil Bucket (`instrument`, item/vessel/bucket/oil); actor: you (`actor`, actor/person/player); target: barrel (`target`, fixture/container/barrel). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/vessel/bucket/oil): becomes item/vessel/bucket/empty
- `target` (fixture/container/barrel): gains status oiled

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

you use Oil Bucket on wood pile.

An act, `use`: the one who acts is you (`actor`, actor/person/player), the thing used is Oil Bucket (`instrument`, item/vessel/bucket/oil), the target is wood pile (`target`, fixture/container/woodpile). The host is the thing used. Params: verb `use`, power `2`.

In the event: host: Oil Bucket (`instrument`, item/vessel/bucket/oil); actor: you (`actor`, actor/person/player); target: wood pile (`target`, fixture/container/woodpile). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/vessel/bucket/oil): becomes item/vessel/bucket/empty
- `target` (fixture/container/woodpile): gains status oiled

Twenty ticks after the event the world is the same as at one tick.
