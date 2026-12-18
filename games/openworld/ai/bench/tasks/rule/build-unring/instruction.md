# Reclaim the stones in a ring

Let me break up a stone ring with a pickaxe and recover two stones.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `impulse/strike` whose host is of the type `fixture/build/ring`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a blow or a tool's work: params power, edge (cut | blunt | pierce | dig), element (optional); the instrument role says what struck (an axe, a hoe)

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty.

### Case 1 (`cases/1.json`, the scene of `request.json`)

stone ring is sent strike (pierce) from Pickaxe.

The host, stone ring (`host`, fixture/build/ring), is sent the impulse `strike` by Pickaxe (`instrument`, item/tool/pickaxe), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `5`, edge `pierce`.

In the event: host: stone ring (`host`, fixture/build/ring); source: Pickaxe (`instrument`, item/tool/pickaxe); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/build/ring): is gone (was fixture/build/ring)
- new: 2 x item/material/stone

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

stone ring is sent strike (pierce) from Redmarch Pickaxe.

The host, stone ring (`host`, fixture/build/ring), is sent the impulse `strike` by Redmarch Pickaxe (`instrument`, item/tool/pickaxe/redmarch_redmarch_pickaxe), in the chain of events an act of you (`actor`, actor/person/player) started. Params: power `5`, edge `pierce`.

In the event: host: stone ring (`host`, fixture/build/ring); source: Redmarch Pickaxe (`instrument`, item/tool/pickaxe/redmarch_redmarch_pickaxe); actor: you (`actor`, actor/person/player). The scene holds 3 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/build/ring): is gone (was fixture/build/ring)
- new: 2 x item/material/stone

Twenty ticks after the event the world is the same as at one tick.
