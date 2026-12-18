# Open and tie up a sack

Let me use the same action to open a sack or close it again, depending on how I found it.

## Add the missing rule

In `/app`, read `ISSUE.md` and `request.json` for the original incident. Each file in `cases/` gives the scene and event for one replay. Check `MODSPEC.md` for the rule format and `ontology/` for available types, statuses, terrains and elements.

Add one or more JSON files under `rules/patch/`. Put one rule object in each file. Its `id` must match its path relative to `rules/` without the extension. For example, `patch/example` belongs in `rules/patch/example.json`. Only add definitions to `types/` or `statuses/` if needed. Leave all other files alone. Run `node validate.mjs` to check your additions.

## The event

Every case below is an event of the kind `impulse/handle` whose host is of the type `fixture/container/sack`: your rule is that type's answer to that kind of event. `MODSPEC.md` on the kind: a bare hand on the host: open, read, talk, push, shake — the host says; param say (a talk verb: ask, chat, gift, trade, follow, bribe, rob, steal, unbelief, apologise, pay, jail, persuade, resist, buy with param item …) when one speaks to it, and a say no rule knows is the host's to answer

The scenes were taken from the game as it was played: each is the 7 by 7 cells around the host at the moment of the event, with everything that stood there.

## The outcome your rule must give

Your rule is held to the validator and then replayed in each case below. The world must change exactly as listed, and in no other way. What the rule says or shows (log lines, sounds, visual effects) is yours to choose and is not compared.

A replay builds the case's scene, sends the event once, and runs the world for twenty ticks with all its rules. The scene is compared with itself before the event at one tick and at twenty. Every status of a replayed scene lasts (none runs out by itself). A line marked as the scene's own course is not your rule's doing, and is compared all the same.

### Case 1 (`cases/1.json`, the scene of `request.json`)

sack is sent handle from you.

The host, sack (`host`, fixture/container/sack; status open), is sent the impulse `handle` by you (`actor`, actor/person/player; status hungry).

In the event: host: sack (`host`, fixture/container/sack; status open); actor: you (`actor`, actor/person/player; status hungry). The scene holds 4 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/container/sack): loses status open

Twenty ticks after the event the world is the same as at one tick.

### Case 2 (`cases/2.json`)

sack is sent handle from you.

The host, sack (`host`, fixture/container/sack), is sent the impulse `handle` by you (`actor`, actor/person/player; status hungry).

In the event: host: sack (`host`, fixture/container/sack); actor: you (`actor`, actor/person/player; status hungry). The scene holds 14 thing(s) in all, each named in the case file by its `key`.

One tick after the event:
- `host` (fixture/container/sack): gains status open

Twenty ticks after the event the world is the same as at one tick.
