# Let attacks pass over allies

Lumi sometimes steps between me and a monster. I still want to fight without hitting her or getting a warning about attacking my own companion.

## What is wrong

In a fight, a press on a companion (for example Lumi) is treated as a blow on her. The game asks "Attack Lumi?", and a blow along the facing (such as a bow's arrow) stops on her instead of going on to what lies beyond. While fighting, a player's blows should not land on their own side.

## Expected behaviour

"In a fight" means `World.fighting(actor)` is true for the one striking.

**Who is on one's side.** Two different actors are on one side when:
- one follows the other, by the follower's `companion` prop (a companion) or its `follow` prop (a person), or
- both follow the same one.

This is plain data any actor carries. Nothing should check whether the actor is the player. An actor is never allied with itself. An actor that follows no one is allied only with those who follow it.

**In a fight:**
- A press (primary action) on one's own side is not a target. It becomes a swing at the air past them. The plan is an attack with `whiff: true`, nothing is asked, and the ally loses no health.
- `Engine.attack` passes over a body of one's own side. A ranged blow goes on to what is beyond: an arrow fired along a line with a fairy beside the shooter and a wolf behind her hits the wolf and leaves the fairy unharmed.
- A blow aimed directly at one's own side becomes a swing at the air.
- A sweep's side targets (the extra bodies a blow lands on beside the main victim) leave one's own side alone.
- `blowGuilt` ignores one's own side as well, so a blow on an ally gives no guilt and nothing is asked.

**Out of a fight**, nothing changes: a press on someone friendly still asks first ("Attack Lumi?"), and declining leaves them unharmed.

Not changed: area skills already leave a companion alone, and monsters' blows are unchanged.

## Requirements

- Alliance is determined from the `companion` prop, then the `follow` prop, as data on any actor. It is symmetric between a follower and its leader, and also covers two followers of the same leader.
- Sparing applies only while the striker is fighting.
- A direct blow, a line blow, a sweep's side hits, the guilt check and the controls' primary press all respect the sparing.
- A blow at one's own side is a whiff (a swing at the air), not a cancelled action.
- Out-of-fight behaviour, including the "Attack X?" question, is unchanged.
- Document the behaviour in design.md §5.2 and in the wiki's controls page (Chinese and English; stamp the English one as the repo's wiki conventions require).

## Interface

- `World.leaderOf(e: Entity): Id | undefined` in `packages/engine/src/world.ts`. It returns the id of whom an actor follows, read from its `companion` prop, else its `follow` prop. It returns `undefined` when neither is a non-empty string.
- `World.allied(a: Entity, b: Entity): boolean` in `packages/engine/src/world.ts`. True when two different actors are on one side, as described above.
- `Engine.spares(a: Entity, b: Entity | Ref | undefined): boolean` in `packages/engine/src/engine.ts`. True when `a` is fighting and `b` resolves to an entity allied with `a`. It is false when `b` is undefined or does not resolve to an entity.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
