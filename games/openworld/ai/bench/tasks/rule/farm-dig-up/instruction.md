# Recover seed from a wheat sprout

I planted wheat in the wrong plot. If I dig up the sprout, let me recover the seed and stop its growth.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `impulse/strike` whose host is of the type `fixture/crop/wheat/sprout`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a blow or a tool's work: params power, edge (cut | blunt | pierce | dig), element (optional); the instrument role says what struck (an axe, a hoe)

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

wheat sprout is sent strike (dig) from Shovel.

The host, wheat sprout (`host`, fixture/crop/wheat/sprout; status stage), is sent the impulse `strike` by Shovel (`instrument`, item/tool/shovel), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `4`, edge `dig`.

In the event: host: wheat sprout (`host`, fixture/crop/wheat/sprout; status stage); source: Shovel (`instrument`, item/tool/shovel); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/crop/wheat/sprout): becomes item/seed/wheat
- `host` (fixture/crop/wheat/sprout): loses status stage

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

wheat sprout is sent strike (dig) from Snow Shovel.

The host, wheat sprout (`host`, fixture/crop/wheat/sprout; status stage), is sent the impulse `strike` by Snow Shovel (`instrument`, item/tool/shovel/frostfang_snow_shovel), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `4`, edge `dig`.

In the event: host: wheat sprout (`host`, fixture/crop/wheat/sprout; status stage); source: Snow Shovel (`instrument`, item/tool/shovel/frostfang_snow_shovel); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/crop/wheat/sprout): becomes item/seed/wheat
- `host` (fixture/crop/wheat/sprout): loses status stage

Twenty ticks after the event the world is the same as at one tick.
