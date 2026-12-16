# wooden floor: burning runs out

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `time/timer` whose host is of the type `tile/floor_wood`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a status ran out on the host (params status, at: its scheduled deadline; actor: who gave it).

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/stage.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same. A cell of the ground is named `sandbox:x,y,z:space`: column x and row y of the case's `terrain` rows (both from 0), storey z, and the space of the cell it fills (floor, soil or volume).

### Case 1 (`cases/1.json`, the scene of `request.json`)

wooden floor: burning runs out.

The status `burning` ran out on the host, wooden floor (`sandbox:3,3,0:floor`, tile/floor_wood), given by you (`actor`, actor/person/player; status hungry). The clock has already cleared it: the host no longer has the status when the event comes. Params: status `burning`, at `5465`.

In the event: host: wooden floor (`sandbox:3,3,0:floor`, tile/floor_wood); actor: you (`actor`, actor/person/player; status hungry). The scene holds 4 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- the cell `sandbox:3,3,0:floor` (tile/floor_wood): becomes tile/ash

Twenty ticks after the event (against the scene before it):
- the cell `sandbox:1,4,0:floor` (tile/floor_wood): gains status burning (the scene's own course: so it is with a rule that changes nothing, too)
- the cell `sandbox:2,5,0:floor` (tile/floor_wood): gains status burning (the scene's own course: so it is with a rule that changes nothing, too)
- the cell `sandbox:3,3,0:floor` (tile/floor_wood): becomes tile/ash
- the cell `sandbox:4,3,0:floor` (tile/floor_wood): gains status burning (the scene's own course: so it is with a rule that changes nothing, too)
