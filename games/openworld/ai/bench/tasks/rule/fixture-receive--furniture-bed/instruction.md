# Set a belonging down by the bed

If I put something down at the bed, move it out of my hand onto the tile and keep track of who owns it.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `impulse/receive` whose host is of the type `fixture/furniture/bed`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: something is put on or into the host: item = the thing. The host decides: take it (emit taken to the item with into) or refuse.

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/receive.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

bed is sent receive (the thing: Horsehair Rope).

The host, bed (`host`, fixture/furniture/bed), is sent the impulse `receive` by Horsehair Rope (`instrument`, item/tool/rope/redmarch_horsehair_rope), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started; the thing it is about (item): Horsehair Rope (`instrument`, item/tool/rope/redmarch_horsehair_rope).

In the event: host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Horsehair Rope (`instrument`, item/tool/rope/redmarch_horsehair_rope). The scene holds 5 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/tool/rope/redmarch_horsehair_rope): moves from hand:actor to tile
- `instrument` (item/tool/rope/redmarch_horsehair_rope): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

bed is sent receive (the thing: Reed Rope).

The host, bed (`host`, fixture/furniture/bed), is sent the impulse `receive` by Reed Rope (`instrument`, item/tool/rope/palefen_reed_rope), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started; the thing it is about (item): Reed Rope (`instrument`, item/tool/rope/palefen_reed_rope).

In the event: host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Reed Rope (`instrument`, item/tool/rope/palefen_reed_rope). The scene holds 5 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/tool/rope/palefen_reed_rope): moves from hand:actor to tile
- `instrument` (item/tool/rope/palefen_reed_rope): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

bed is sent receive (the thing: Chaff Bread).

The host, bed (`host`, fixture/furniture/bed), is sent the impulse `receive` by Chaff Bread (`instrument`, item/food/bread/tithe_chaff_bread), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started; the thing it is about (item): Chaff Bread (`instrument`, item/food/bread/tithe_chaff_bread).

In the event: host: bed (`host`, fixture/furniture/bed); actor: you (`actor`, actor/person/player; status hungry); instrument: Chaff Bread (`instrument`, item/food/bread/tithe_chaff_bread). The scene holds 5 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `instrument` (item/food/bread/tithe_chaff_bread): moves from hand:actor to tile
- `instrument` (item/food/bread/tithe_chaff_bread): owner = "actor"

Twenty ticks after the event the world is the same as at one tick.
