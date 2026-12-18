# Keep mealtimes running while I'm away

When I come back to a map after mealtime, the residents should have eaten even though I wasn't there to watch.

## What is wanted

A person who is away from the active map misses the periodic clocks that run on it, so hunger is only caught up when they return. Nothing makes up for the meals their schedule would have had in that time. People who were away for days come back already starving, even though their day has a meal slot (a slot that tends `hungry`).

A period clock should be able to name the want that a slot of a host's day sees to. When a host returns to the active map after being away past such a slot, the host should be treated as having had that meal. The meal feeds them, and the time away is counted from the meal rather than from when they left.

## Expected behaviour

- A period definition may name a want, for hunger `hungry`. When a host with a schedule comes back on the active map after more than one tick away, the engine finds the most recent start of a schedule slot that tends that want. That slot must have begun after the host was last seen and no later than now.
  - If there is such a slot, the host's time away is counted from that slot's start, not from when they were last seen.
  - The clock's event also reaches the host first, carrying an extra param `tended` whose value is the named want. It arrives before the ordinary period event of the same clock.
- The hunger rule reacts to that `tended: hungry` event by feeding the host fully, to their `maxHunger`.
- A host whose day has no such slot, or who has no schedule at all, is unchanged. Their hunger catches up from when they were last seen, so they go hungrier.
- A host seen on consecutive ticks is unaffected. The behaviour applies only on return from away.
- Example: a person's day has a one-hour meal slot at noon that tends `hungry`, and their hunger is 13 of 20. A full day passes unseen, from 06:00 to 06:00, past noon. On the next tick they have hunger of at least 19. A second person with no meal slot and the same starting hunger is at most 12.

## Requirements

- The hunger clock in the content ontology names `hungry` as the want its meals see to.
- The `body/hunger` rule feeds the host to full when the period event carries `tended: hungry`.
- Ordinary hunger events (without `tended`) behave as before.
- The `tended` event is offered before the normal period event for that host.
- The time away is computed from the meal slot only when a meal slot was passed. Otherwise the old catch-up applies.
- Slot start times are derived from the current hour and the slot's `from` hour, going back at most one day. Slots that wrap midnight are handled.
- Saves that have no pace record for a host are unaffected, because there is no "away" to measure.
- Existing behaviour for household larders, full bellies and morning restocks keeps working: eating from one's own household's larder only, a full belly eating nothing, and a larder that missed a morning restocking when next seen.

## Interface

- `PeriodDef.tendedBy?: string` in `packages/engine/src/types.ts`. It is the want that a slot of a host's day sees to and that this clock brings.
- `Wellbeing.tendedSince(e: Entity, status: string, since: number): number | undefined` in `packages/engine/src/wellbeing.ts`. It returns the tick at which the host last began a slot of their day that tends `status`. That tick must be later than `since` and no later than now. It returns `undefined` if there is none or if the entity has no `npc`.
- The `time/period` event has a new param `tended`, whose value is the clock's `tendedBy` want. It is only present on the extra event sent to hosts that had a meal while away.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
