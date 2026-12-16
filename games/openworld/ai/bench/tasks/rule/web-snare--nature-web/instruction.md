# cobweb begins contact (under) → sporecap

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `contact/begin` whose host is of the type `fixture/nature/web`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: the host and other start, keep, or stop touching. Param how, from the host's side: on (I stand on other), under (other stands on me), in (I am inside other), contains (other is inside me), held (I am in other's hand), holds (other is in my hand), in-region (I stand in the region other: a named area of a map, type region, or a room, region/room, found where cells are walled round and covered), encloses (other stands in me, a region). Only where a stance (ground, air, water) meets a reach: a flyer never touches lava.

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/touch.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

cobweb begins contact (under) → sporecap.

The host, cobweb (`host`, fixture/nature/web; status stage), and sporecap (`other`, actor/creature/fungus/sporecap) start touching: sporecap stands on the host. Params: how `under`.

In the event: host: cobweb (`host`, fixture/nature/web; status stage); other: sporecap (`other`, actor/creature/fungus/sporecap). The scene holds 14 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `other` (actor/creature/fungus/sporecap): gains status webbed

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

cobweb begins contact (under) → wolf.

The host, cobweb (`host`, fixture/nature/web; status stage), and wolf (`other`, actor/creature/beast/wolf) start touching: wolf stands on the host. Params: how `under`.

In the event: host: cobweb (`host`, fixture/nature/web; status stage); other: wolf (`other`, actor/creature/beast/wolf). The scene holds 14 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `other` (actor/creature/beast/wolf): gains status webbed

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

cobweb begins contact (under) → fairy.

The host, cobweb (`host`, fixture/nature/web; status stage), and fairy (`other`, actor/companion/fairy) start touching: fairy stands on the host. Params: how `under`.

In the event: host: cobweb (`host`, fixture/nature/web; status stage); other: fairy (`other`, actor/companion/fairy). The scene holds 14 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `other` (actor/companion/fairy): gains status webbed

Twenty ticks after the event (against the scene before it):
- `n3` (actor/person/player): hp -2 (the scene's own course: so it is with a rule that changes nothing, too)
- `other` (actor/companion/fairy): gains status webbed
