# Show when the player gets hungry

When my hunger reaches the game's hungry threshold, my character should actually feel hungry.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `threshold/cross` whose host is of the type `actor/person/player`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a prop of the host came to a declared line (param name: broken at hp 0 — for every thing with durability: a person goes down, a tree falls, a rock breaks into its makeup; hungry under six tenths of maxHunger, and back over it with param way "up" — the host gains or loses the status hungry, and hunger falls slowly while it lasts; param prop).

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/break.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you crosses hungry.

The prop `hunger` of the host, you (`host`, actor/person/player), came to the declared line `hungry`. Params: name `hungry`, prop `hunger`.

In the event: host: you (`host`, actor/person/player). The scene holds 2 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/person/player): gains status hungry

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you crosses hungry.

The prop `hunger` of the host, you (`host`, actor/person/player; status poisoned), came to the declared line `hungry`. Params: name `hungry`, prop `hunger`.

In the event: host: you (`host`, actor/person/player; status poisoned). The scene holds 13 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/person/player): gains status hungry

Twenty ticks after the event (against the scene before it):
- `host` (actor/person/player): gains status hungry
- `host` (actor/person/player): hp -2 (the scene's own course: so it is with a rule that changes nothing, too)

### Case 3 (`cases/3.json`)

you crosses hungry.

The prop `hunger` of the host, you (`host`, actor/person/player; status wet), came to the declared line `hungry`. Params: name `hungry`, prop `hunger`.

In the event: host: you (`host`, actor/person/player; status wet). The scene holds 7 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/person/player): gains status hungry
- `n2` (actor/companion/fairy): stands at 3,2 (was at 3,1) (the scene's own course: so it is with a rule that changes nothing, too)

Twenty ticks after the event (against the scene before it):
- `host` (actor/person/player): gains status hungry
- `n2` (actor/companion/fairy): stands at 1,3 (was at 3,1) (the scene's own course: so it is with a rule that changes nothing, too)
