# you is sent notify (faith) from high altar

The repository in `/app` is a rule-based game world: every mechanic is a rule in `rules/` (JSON), `MODSPEC.md` documents the rule format, and `ontology/` lists the types, statuses, terrains and elements a rule may use. An event of this world reaches an outcome that no rule defines. `ISSUE.md` describes it, `request.json` holds the full request with the scene the event happened in, and `cases/` holds the scene and the event of each case below.

Write the rule that gives this outcome, as one or more JSON files under `rules/patch/` (and, only if the rule needs them, new types under `types/` or statuses under `statuses/`). Do not change any other file. `node validate.mjs` runs the world's validator on what you added.

## The event

Every case below is an event of the kind `impulse/notify` whose host is of the type `actor/person/player`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: news for the host: params what (a key) and value — a topic for the story, the player's stage, a defeat for the one who struck; for people: pay (amount, to the source), give (the item, to the source), surrender, jail (map, x, y, hours), news (deeds), chat, calm; for a watch: report (actor, amount, key), pardon.

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there. The world's general rule `rules/core/notify.json` leaves this case undefined, and until a rule answers, its default runs, which changes nothing in these scenes.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

you is sent notify (faith) from high altar.

The host, you (`actor`, actor/person/player; status hungry), is sent the impulse `notify` by high altar (`source`, fixture/sacred/altar/high; status prayed), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started. Params: what `faith`, delta `4`.

In the event: host: you (`actor`, actor/person/player; status hungry); source: high altar (`source`, fixture/sacred/altar/high; status prayed). The scene holds 6 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `actor` (actor/person/player): faith = 4

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

you is sent notify (faith) from altar.

The host, you (`actor`, actor/person/player; status hungry), is sent the impulse `notify` by altar (`source`, fixture/sacred/altar; status prayed), in the chain of events an act of you (`actor`, actor/person/player; status hungry) started. Params: what `faith`, delta `4`.

In the event: host: you (`actor`, actor/person/player; status hungry); source: altar (`source`, fixture/sacred/altar; status prayed). The scene holds 6 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `actor` (actor/person/player): faith = 4

Twenty ticks after the event the world is the same as at one tick.
