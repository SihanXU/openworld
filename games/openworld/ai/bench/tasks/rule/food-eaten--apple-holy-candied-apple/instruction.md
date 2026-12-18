# Remove a candied apple once eaten

When a zombie finishes my candied apple, the apple should be gone.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `impulse/notify` whose host is of the type `item/food/apple/holy_candied_apple`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: news for the host: params what (a key) and value — a topic for the story, the player's stage, a defeat for the one who struck; for people: pay (amount, to the source), give (the item, to the source), surrender, jail (map, x, y, hours), news (deeds), chat, calm; for a watch: report (actor, amount, key), pardon.

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/notify.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

Candied Apple is sent notify (eaten) from zombie.

The host, Candied Apple (`instrument`, item/food/apple/holy_candied_apple), is sent the impulse `notify` by zombie (`source`, actor/creature/undead/zombie; status wet), in the chain of events an act of you (`actor`, actor/person/player; status hungry, wet) started. Params: what `eaten`.

In the event: host: Candied Apple (`instrument`, item/food/apple/holy_candied_apple); actor: you (`actor`, actor/person/player; status hungry, wet); source: zombie (`source`, actor/creature/undead/zombie; status wet). The scene holds 6 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/food/apple/holy_candied_apple): is gone (was item/food/apple/holy_candied_apple)

Twenty ticks after the event (against the scene before it):
- `instrument` (item/food/apple/holy_candied_apple): is gone (was item/food/apple/holy_candied_apple)
- `n1` (actor/creature/undead/zombie): is gone (was actor/creature/undead/zombie) (the scene's own course: so it is with a rule that changes nothing, too)
- `source` (actor/creature/undead/zombie): is gone (was actor/creature/undead/zombie) (the scene's own course: so it is with a rule that changes nothing, too)
