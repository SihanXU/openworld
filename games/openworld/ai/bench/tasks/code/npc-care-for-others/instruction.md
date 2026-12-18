# Let people look after others and their belongings

If a villager sees a loved one in trouble or their own crate on fire, I'd like them to try to help.

## What is wanted

An actor currently reacts only to trouble that befalls themselves. A crate that is burning, or a household member who is on fire, is no concern of theirs. We want an actor to treat what harms those they keep as their own trouble too, ranked after their own.

The circle they keep:
- Their companions and leader, and members of their own household: weight 0.8 of their own.
- Their own things and their household's things: weight 0.5.
- A stranger, and a stranger's things, are not cared for at all.

This applies within a walk of the actor, on the active map. Only things bearing a status that harms them count; the set of such things on a map is read once in a while, not every tick. The ways of dealing with the trouble are the same as for oneself, aimed at the other thing: an empty bucket is filled at the water and the fire on one's own crate is put out.

Also wanted:
- A way to ask whether using a given item on oneself would put right something the actor minds (a meal for hunger, a draught for a wound), so a later piece of work can use it when choosing what to buy or fetch.
- The record of what an outcome does to a thing's props should be named for what it is: the props it moves. Whatever scans writes to the state must still recognise this name.

## Expected behaviour

- Nell's troubles include "crate is burning, as a danger" when her own crate is on fire within walking distance. The same crate owned by someone else yields no trouble for her about it.
- Given Nell holding an empty bucket, water on the map, and her crate burning (kept burning while she works), she fills the bucket and puts the fire out within a few hundred ticks. The crate survives.
- Care for another thing:
  - A household-mate: 0.8.
  - A person of another household: 0.
  - A crate owned by Nell's household: greater than 0 (0.5).
  - A crate owned by a stranger: 0.
  - Companions and leader (allied): 0.8.
- Asking whether an item would cure a trouble returns true when using it would remove the status, or raise the prop the status is drawn under (food for hunger). Nothing a rule doesn't answer counts as a cure.

## Requirements

- Troubles for an actor include harm to cared-for people and things within a walk (about 12 steps) on the same map, weighted by the care and marked as danger, after the actor's own troubles.
- Only actors that are people on a tile get these extra troubles; the harmed-things list is cached for about 10 ticks per map.
- A cared-for thing is never one's own place to leave: only what it bears counts, not its surroundings.
- The ways to deal with the trouble (e.g. fill a bucket, put out a fire) work for these subjects as for oneself.
- A stranger's things never produce trouble.
- The delta's prop-changes field is renamed `moves`, replacing `props`, everywhere it is read, written or merged, including the writes scan.
- Existing behaviour regarding the actor's own trouble is unchanged, including days written for the weather.

## Interface

In `packages/engine/src/wellbeing.ts`:

- `Delta.moves: Record<string, number>` — replaces `Delta.props`; the props an outcome moves and by how much.
- `Wellbeing.careFor(e: Entity, o: Entity): number` — how much `e` cares for `o`: 0.8 for allied or same-household people, 0.5 for things `e` owns or its household owns, 0 otherwise.
- `Wellbeing.wouldCure(e: Entity, item: Entity, t: Trouble): boolean` — whether using `item` on `e` would put right the trouble `t`.
- `Wellbeing.troublesOf(subject: Entity, care: number): Trouble[]` — the harming statuses of a cared-for thing, weighted by the care (already exists; now used by `troublesFor`).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
