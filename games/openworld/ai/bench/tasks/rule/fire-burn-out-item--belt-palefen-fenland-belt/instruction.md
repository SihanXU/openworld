# Burn the Fenland Belt to ash

If the Fenland Belt burns up, I should find ash where the belt used to be.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `time/timer` whose host is of the type `item/clothing/belt/palefen_fenland_belt`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a status ran out on the host (params status, at: its scheduled deadline; actor: who gave it).

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/stage.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

Fenland Belt: burning runs out.

The status `burning` ran out on the host, Fenland Belt (`host`, item/clothing/belt/palefen_fenland_belt), given by you (`actor`, actor/person/player; status hungry). The clock has already cleared it: the host no longer has the status when the event comes. Params: status `burning`, at `5710`.

In the event: host: Fenland Belt (`host`, item/clothing/belt/palefen_fenland_belt); actor: you (`actor`, actor/person/player; status hungry). The scene holds 14 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (item/clothing/belt/palefen_fenland_belt): becomes item/material/ash

Twenty ticks after the event the world is the same as at one tick.
