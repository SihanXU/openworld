# Teach residents what can help them

If someone is burning, I'd like them to know what can put the fire out. Use the game's rules to work out what hurts each character and what helps.

## What is wanted

People in the game stand in the rain and burn where they stand. Their goals know threats and hunger, but nothing of what the world itself does to them. Writing one goal per hazard (rain, fire, hunger) would leave behaviour blind to the world's own model: a rule added later (a cloak that keeps rain off, a herb that stops a bleed) would change nothing they do.

The engine needs a "wellbeing" reader, reachable as `engine.wellbeing`, that answers from the rules alone:

- What does an outcome do to a given thing?
- What does bearing a status do, and how much does it weigh on the bearer?
- What does standing at a place do to one?
- What is wrong for an actor, and does a given outcome cure it?

The engine code for this must name no particular weather, fire or hunger. Everything specific comes from game data and the rule library.

Reading is by dry run of the rule library: nothing in the world changes, the dice are left as they were, and a chance in a rule is read as "what may happen" (it comes up).

Supporting data the reader needs:

- A status can declare how much one minds it beyond any harm it does (`mind`).
- A kind of thing can have its own weights for statuses, resolved down its type chain (`minds`).
- A tag `endures:<id>` marks a thing that bears that status without minding it.
- An engine module can declare what its primitive does to its host (`reads`), so that, for example, the needs module's `feed` is read as filling hunger.
- In the game's data, wet, oiled, frozen and hungry are minded; roles that are out in the weather do not mind wet.

## Expected behaviour

**Reading an outcome.**
- An event's outcome on one thing is followed down the impulses it sends. An impulse reaches the subject if it is sent to a role the subject fills, or to whoever an area, a map or its sky would reach where the subject would stand. Following is depth-limited.
- A thing can be read as another kind (an empty bucket read as a full one) or as bearing a status it does not yet bear (a crate not yet burning asked what burning would do).
- The result reports the statuses given and taken, health given or taken, props moved, whether the thing is destroyed or broken down, the kind it becomes (if it is transformed), and whether somewhere along the way the rules gave no answer.
- An outcome the rules do not answer is flagged as unknown and is never counted as a cure.

**Bearing a status.**
- Burning harms: its pulse costs health. A status harms if its pulse costs health or destroys the bearer.
- Weight of a status on an actor: its harm (a fixed `HARM` amount) plus how much it is minded (the actor's kind's weight, else the status's own), and nothing but the harm to one who endures it.
- Example: a villager bearing burning and wet. Burning weighs at least `HARM`; wet weighs 1. A farmer (a weathered role) weighs wet as 0. A villager tagged `endures:wet` weighs wet as 0.
- Troubles for that villager come out as burning (a danger) then wet (not a danger).

**Standing at a place.**
- What a place does is what standing there brings: the contacts one would make there (floor, things at the cell, regions), answered in both directions; the world's clocks acting there (rain under the open sky); and the pulses of things bearing a status within a couple of cells (a burning neighbour).
- A burning cell would set one burning, and that weighs at least `HARM`; a cell not near it brings nothing.
- Rain makes one wet under the open sky and not under a roof (an indoor map).
- A place's reading may be remembered for a short while, but must not go stale when the weather, the kind, or the statuses borne change.

**What is wrong, and what cures it.**
- Troubles for an actor: the statuses it bears that weigh anything, what the place it stands in brings, and health running low (under half of its max).
- A trouble is a danger when it weighs at least `HARM`.
- An outcome cures a status if it removes the status, or raises the prop the status is drawn under (a threshold below some value, e.g. food raises hunger and so cures "hungry"). For health, an outcome cures if it heals. An outcome that harms, destroys, or is unknown never cures.
- Eating an apple cures hungry; using a stone does not.
- An empty bucket used at water would become a full water bucket; a full water bucket used on a burning crate cures burning (read with the bucket as a full one).

## Requirements

- `engine.wellbeing` exists on every engine and is available from the engine package's public exports.
- The reader contains no hard-coded knowledge of rain, fire, hunger or any specific status or kind; data and rules drive it.
- All readings are dry runs: no world state changes and the random state is left as it was; chances are read as coming up.
- Outcomes are followed down emitted impulses, to a named role or to those an area, a map or its sky would reach where the subject would stand, to a limited depth.
- Reading can treat a thing as another kind, or as bearing extra statuses.
- A status's harm is judged by whether bearing it costs health or destroys the bearer, read for the actor's kind and current statuses (cached, but not stale when the rule library changes).
- Weight: harm plus the actor kind's weight for the status, else the status's own `mind`; zero mind (harm only) for one with the `endures:<id>` tag; a minus-valued mind counts as zero.
- Place reading covers contacts both directions, the world's clocks, and nearby pulses.
- Cures: removal of the status, or raising the prop the status is drawn under; never from an unknown, destroying or harming outcome.
- Game data: wet, oiled, frozen, hungry carry a `mind`; the weathered roles do not mind wet. The needs module's `feed` is declared to fill hunger.
- Troubles list ordering: statuses one bears (in order borne), then the place's, then low health.

## Interface

All in `packages/engine/src/wellbeing.ts`, re-exported from the engine package index; `Engine` gets a `wellbeing: Wellbeing` field (`packages/engine/src/engine.ts`).

- `export const HARM: number` — the weight of health lost to a harm (10); a trouble weighing this much or more is a danger.
- `export const LOW_HP: number` — the share of max health under which health is itself a trouble (0.5).
- `export interface Delta { adds: Set<string>; removes: Set<string>; hp: number; props: Record<string, number>; gone: boolean; becomes?: string; unknown: boolean }`
- `export interface Trouble { subject: Id; status: string; weight: number; danger: boolean; place?: boolean }` (`status` is `'hp'` for health or a place that costs it)
- `export interface Swap { id: Id; type?: string; bears?: string[] }` — one thing read as another kind and/or bearing statuses.
- `export class Wellbeing` with constructor `(eng: Engine)` and methods:
  - `outcome(ev: GameEvent, subject: Id, at?: Pos, depth?: number, swap?: Swap): Delta` — default depth 3; `at` defaults to the subject's position.
  - `harms(e: Entity, status: string): boolean`
  - `weight(e: Entity, status: string): number`
  - `cures(d: Delta, status: string): boolean`
  - `placeAt(e: Entity, at: Pos): Delta`
  - `placeWeight(e: Entity, at: Pos): number`
  - `troubles(e: Entity): Trouble[]`
  - `troublesOf(subject: Entity, care: number): Trouble[]` — troubles of a thing one cares for: only harmful statuses it bears, weighted `HARM * care`, all dangers.
- `export function merge(a: Delta, b: Delta): void` — folds `b` into `a`.
- Data additions the reader depends on: `StatusDef.mind?: number`, `TypeDef.minds` (resolved per kind, so `onto.resolve(type).minds`), the `endures:<id>` tag, and `EngineModule.reads` surfaced to the reader through `engine.effectReads` (a map from effect op to a function returning `{ hp?, props? }` for that effect).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
