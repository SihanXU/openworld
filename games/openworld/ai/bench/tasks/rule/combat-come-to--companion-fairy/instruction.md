# fairy: down runs out

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `time/timer` whose host is of the type `actor/companion/fairy`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a status ran out on the host (params status, at: its scheduled deadline; actor: who gave it).

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/stage.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

fairy: down runs out.

The status `down` ran out on the host, fairy (`host`, actor/companion/fairy; status wet), given by you (`actor`, actor/person/player; status hungry, wet). The clock has already cleared it: the host no longer has the status when the event comes. Params: status `down`, at `9915`.

In the event: host: fairy (`host`, actor/companion/fairy; status wet); actor: you (`actor`, actor/person/player; status hungry, wet). The scene holds 5 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): hp +6

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

fairy: down runs out.

The status `down` ran out on the host, fairy (`host`, actor/companion/fairy), given by you (`actor`, actor/person/player; status hungry). The clock has already cleared it: the host no longer has the status when the event comes. Params: status `down`, at `6215`.

In the event: host: fairy (`host`, actor/companion/fairy); actor: you (`actor`, actor/person/player; status hungry). The scene holds 11 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): hp +6

Twenty ticks after the event the world is the same as at one tick.

### Case 3 (`cases/3.json`)

fairy: down runs out.

The status `down` ran out on the host, fairy (`host`, actor/companion/fairy), given by storm wisp (`actor`, actor/creature/wisp/storm_wisp). The clock has already cleared it: the host no longer has the status when the event comes. Params: status `down`, at `4905`.

In the event: host: fairy (`host`, actor/companion/fairy); actor: storm wisp (`actor`, actor/creature/wisp/storm_wisp). The scene holds 5 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (actor/companion/fairy): gains status wet (the scene's own course: so it is with a rule that changes nothing, too)
- `host` (actor/companion/fairy): hp +6
- `host` (actor/companion/fairy): stands at 3,4 (was at 3,3) (the scene's own course: so it is with a rule that changes nothing, too)

Twenty ticks after the event (against the scene before it):
- `host` (actor/companion/fairy): gains status wet (the scene's own course: so it is with a rule that changes nothing, too)
- `host` (actor/companion/fairy): hp +6
- `host` (actor/companion/fairy): stands at 1,5 (was at 3,3) (the scene's own course: so it is with a rule that changes nothing, too)
