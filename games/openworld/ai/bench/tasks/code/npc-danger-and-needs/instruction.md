# Help residents get out of danger and find relief

People can tell when something is hurting them. Give them a way to move to safety, find a remedy or use what they have.

## What is wanted

The engine already has a wellbeing reader (`Engine.wellbeing`) that can tell what is wrong for an actor: statuses it minds, harmful places, low health. Nothing yet makes anyone act on it. People stand in the rain and burn where they stand.

Add two goals to the goal system that take what is wrong for an actor and put it right, using only what the rule library says (no goal code that names rain, fire or hunger):

- `danger`: what harms. It runs first of all, except during a boss's fight. It is in the world's goal order and in the kernel's default order.
- `need`: the rest of what one minds. It runs before the day's round (schedule), and before the society module's way of the same goal, which buys or takes a meal.

Everything the actor needs to decide is read from the rules: which place brings a trouble, which place cures it, which act cures it, and which thing made first would cure it.

## Expected behaviour

A way to put a trouble right is the cheapest of:

1. **A place.**
   - Away from what the place brings: out of the rain under a roof, off a burning cell.
   - Or to a place that cures it, within a walk: a person on fire goes to wet ground (e.g. mud) and is put out.
   - If the trouble comes from the place and nothing near is free of it, the person goes to one of their own places on another map that brings nothing, walking across portals.
2. **An act.**
   - Use something they carry, or may take. May take means their own, their household's, or nobody's; never another's.
   - Use it on the one it is for.
   - Or use the hands on something about (e.g. warm at a fire).
   - Or first make a thing (an empty bucket filled at the water) whose made kind cures it.

Cases that matter:

- A person on fire, with mud five cells away on open grass, walks to the mud and the burning stops there.
- A person standing on a burning cell steps off it.
- In rain, a villager with a covered place nearby goes under it and stays while it rains. A farmer, whose role is out in the weather, keeps working where they are. When the rain stops, the villager's day takes them out again.
- A hungry person carrying food eats it; their hunger rises.
- A way, once found, is kept and followed step by step. Ways are found a few at a time each tick, not all at once. A way is dropped when the trouble is gone, or when a thing made on the way is not the kind that was looked for.
- Holding off: a person out of what they mind does not walk back into it while their day would take them there (the street in the rain). They stay until it passes.
- When the player enters a map, people are placed in one of their own places that brings nothing, rather than where their day would put them if that place brings what they mind.
- A day written specifically for the weather (a storm's) says where the person is in it, and its places are not refuged from or held off.
- Readings are cached: places for a short time, cures of kinds until the rules change.

## Requirements

- `danger` and `need` are goals of the goal system. `danger` is second after `encounter` in the kernel default order and in the openworld ontology's goal list; `need` keeps its place before the day's round.
- The kernel's `need` goal runs the wellbeing turn for need. The society module's `need` still runs after it.
- Neither goal applies to the player, to bosses, to sleepers, or to an actor not on a tile of the active map.
- Troubles are about oneself. A thing read as a place trouble that a weather-written day already covers is borne, unless it is a harm.
- Of the ways available, the cheapest is chosen; a way is only an act on others' things if the rules say it cures, and acts that would hurt the actor (beyond the one they are for) are not taken.
- A person does not take what another owns.
- A stale way is let go after a time, and when no way is found the actor tries again only after a delay.
- Creatures with no daily round of their own can still step away from a harmful place.
- The place's reading is keyed by kind (type, tags, statuses), not by individual, so alike actors share it; the place is looked at again every so often, and at once on a step to another cell.
- The goal's cost must stay small: on the order of 0.15 ms a tick in sun.

## Interface

All in `packages/engine/src`, unless said otherwise.

- `behaviour.ts`:
  - `GOALS` gains `'danger'` after `'encounter'`.
  - `KERNEL_GOALS.danger`: `{ paced: true, urgent: true, run }` calling `eng.wellbeing.turn(e, active, 'danger')`.
  - `KERNEL_GOALS.need`: `{ paced: true, run }` calling `eng.wellbeing.turn(e, active, 'need')`.
- `games/openworld/content/src/ontology.ts`: the world's goal list gains `'danger'` after `'encounter'`.
- `wellbeing.ts`, on `Wellbeing`:
  - `turn(e: Entity, active: string, goal: 'danger' | 'need'): boolean`
  - `troublesFor(e: Entity): Trouble[]`
  - `forget(): void`: lets go of all ways in hand and per-actor memory.
  - Exported types: `Step` (`{ go: Pos; near?: number } | { act: 'use' | 'hands' | 'take'; target: Id; instrument?: Id; becomes?: string }`) and `Remedy` (`{ trouble: Trouble; goal: 'danger' | 'need'; steps: Step[]; at: number; cost: number }`).
  - `placeWeight(e: Entity, at: Pos): number` is used by `NpcSim`. It is how much `e` minds what the place at `at` brings: 0 or less for nothing.
- `npc.ts`, on `NpcSim`:
  - `anchor(e: Entity): Pos | undefined`: where one's day has them now.
  - `anchors(e: Entity): Pos[]`: all of one's own places (every schedule variant, resident schedule), nearest maps first.
  - `refuge(e: Entity, s: Pos): Pos | undefined`: one of one's own places that brings nothing, if `s` brings what they mind; undefined when the day is written for the weather or `s` is fine.
  - `walkTo(e: Entity, active: string, to: Pos, near?: number): 'arrived' | 'walking' | 'unreachable'`: walks toward a place (onto it, or within `near`), across maps by portals.
- `people.ts`: `dayForWeather(eng: Engine, e: Entity, cal?: Calendar): boolean`. True when the day the person keeps now is one written for the current weather (a storm's counts for rain).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
