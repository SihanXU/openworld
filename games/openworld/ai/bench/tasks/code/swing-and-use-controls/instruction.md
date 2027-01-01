# Swing with the left button and use items with the right

I want to know what a click will do before I make it. Left should swing, and right should use the held item when the target allows it.

## What is wrong (for a fix) or What is wanted (for a feature)

Today the left click's meaning depends on what is in hand. With a stone held, a punch at a slime becomes "use the stone on the slime", and the world is asked about it. The right click (the "action") only picks among E, F and G, and never uses the held object on the thing aimed at, so unlocking a chest, cooking over a fire or feeding a cow is left to R/the left click.

Wanted: each mouse button says one sentence.
- **Left click = swing.** A tool does its own work, a weapon its blow, and a built thing in hand is set down. With any other object in hand, or nothing, it is a blow with the main hand's weapon, else the fist. It is never the held object's use.
- **Right click (the action)** also covers the held object's use on what is aimed at, where that use does something. It never covers a tool's or a weapon's use.

The left click is a new engine input `primary` (a `Key`). Holding the button repeats the act at the pace of a swing. The runtime must send the left button as `primary` on press and release, with R as the exact use (and its chooser), and show it in the tip and the key table.

## Expected behaviour

**`plan('primary', aim)`**
- Weapon held: the same plan as `plan('use', aim)` (an attack with the held instrument). Tool held (e.g. a hoe at grass): the same plan as `plan('use')` (e.g. `farm/till`, "Till grass"). Built thing held (e.g. a wall): a plan that sets it down.
- Any other object held (e.g. a stone) or nothing held: a blow with no instrument, even if an object is selected. Example: a stone held with a slime ahead gives an attack plan, key `use`, verb `use`, no instrument, label "Punch green slime". Running it hurts the slime, and the stone stays in hand. If a weapon sits in the main hand while another object is held (the sword in hand while bread is selected), the blow is the weapon's.
- Targets of a blow: someone first, then things that cannot be carried. A loose, carriable thing (a stick on the grass) is never struck, so with only a stick there the plan is `undefined`. A boulder is struck. A slime drawn under a stick is the target, not the stick.
- A person or a companion is struck only while the weapon is drawn (status `drawn`, X). Otherwise there is no plan (a villager with bread in hand gives `undefined`; drawn, an attack on them). A companion is never the target.
- Never aimed at oneself: pointing at one's own cell gives `undefined`.
- No chooser: `choices('primary', …)` is `[]`, and `plan('primary', aim, layer)` with any layer is `undefined`.
- The plan the left click made is carried out with a new swing step, which paces it. A blow is made at once (the attack has its own cooldown). A tool's work waits for the attack's cooldown to be ready and then starts it, so tool work and blows share one beat.
- `planFor('primary', …)` (the aim's shown target kept when the player walked a step) works like the other keys.

**Holding the button (`again(first, aim)`)**
- It repeats the press's act at the aim, at the swing's pace: a blow wherever the aim meets one, or the same work done by the same rule (a row of soil tilled, one tree after another).
- It does nothing if the new plan is unknown to the world (`unknown`), needs a confirm, changes nothing, or is a different kind of act than the first (blow vs. work), or, for work, a different rule. A bucket filled at water must not be poured back while the button stays down.
- Tool work waits for the swing's beat: the first cell is done at once, and the next only after the cooldown has passed.

**The right click (`plan('action', …)`)**: the thing aimed at first, then what is held.
- Someone to talk to: a word (hands), whatever is held. Using the held thing on them is R's (`plan('use')`, instrument `held`).
- A creature: the held object used on it where that does something (wheat fed to a cow, label "Feed Wheat to cow") comes before the bare hands. If nothing is known to do with the held object (a stone to a cow), the hands.
- Otherwise: the bare hands where they change something (a chest opens, a stone is read, etc.). Then the held object's use where it does something (raw meat on a lit fire cooks, `use/cook`, and the meat becomes cooked meat; a key on a locked chest unlocks it and opens it). Then the hands where they only say something. Then the take, ground and self rules as before.
- A bare hand at a lit fire only warms (no change), so with nothing held the action is the hands. With a hoe held it stays the hands too: a tool's work (or a weapon's blow) is never the action's.
- An object counts for this step only when it is not a tool, not a weapon and not a built thing.

**Completeness**: with `primary` among the inputs tried over the scene's tiles and layers, every plan it gives is deterministic (the same twice), is of key `use`, and has verb `use`, with an attack when no instrument is held.

## Requirements

- `Key` gains `'primary'`; `Frame.keys` may carry a `primary` view; the left click's view is filled like the others.
- `plan`, `planFor`, `choices` and the aim handling accept `primary` as described.
- The held object is ignored (as if the hand were empty) while planning the left click's blow, but a tool or a built thing in hand is still its own use.
- Pressing the left button sends `primary` on press and release; the worker repeats it while held, never during fishing, a menu, a question or a paused world, and it stops when the button is let go. A built thing in hand keeps the left click as its use (with a chooser on a long press).
- R is the exact use with its chooser (a floor in hand keeps R for the ceiling).
- The tip shows the left click, the right click, and E, F, G, R where they differ; the key table and docs say the same.
- Existing behaviour for `use`, `hands`, `take`, `put`, `self` is unchanged.

## Interface

- `Key` in `packages/engine/src/controls.ts` becomes `Plan['key'] | 'action' | 'primary'`.
- `Controls.swing(plan: Plan): { panel?: Id }` in `packages/engine/src/controls.ts`. Runs the left click's plan at a swing's pace: a blow at once, a tool's work only when the attack cooldown `atk:<player id>` is ready, then it sets that cooldown.
- `Controls.again(first: Plan, aim?: Aim): void` in `packages/engine/src/controls.ts`. Repeats the press's act at the aim as above.
- `Controls.plan('primary', aim?)` and `Controls.choices('primary', aim?)` (via the existing methods) and `Controls.planFor('primary', …)`.
- `Frame.keys.primary?: KeyView` in `packages/engine/src/snapshot.ts`.
- Runtime message `{ t: 'primary'; on: boolean; tile?: Tile }` in `packages/runtime/src/protocol.ts` (`ToWorker`).
- `NO_EXPIRY`, `Controls` and `Key` are used from `@openworld/engine`; `Controls.placeable` is used by the runtime, so `Controls` must be exported from the package.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
