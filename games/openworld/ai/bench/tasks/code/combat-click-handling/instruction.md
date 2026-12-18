# Keep combat clicks in the fight

In a fight I can miss a target by a tile and get interrupted by a question about the floor. If I swing at empty ground, let the swing miss.

## What is wrong

Mid-fight, a left click on the floor, or on something the world has never seen, or a use of the held item that the world has never seen, sends the act to the modder (world learning). The player stays locked while that question is answered. In the middle of a fight a press must not run an experiment.

Also, out of a fight, a sword or a bow clicked at bare ground that has never been struck turns into an experiment, where it should simply be a swing at the air.

"In a fight" means the same thing as the existing `fighting` condition and the fight's music: the player struck someone, was struck, or was chased by a hostile within the fight window. That test should be available in one place on the world and used by the condition and the snapshot's `fighting` flag as well.

## Expected behaviour

**In a fight, left click (`primary`, no layer chosen):**
1. If a foe (hostile to the player, or the player hostile to it) stands in the aimed cell or in one of the four cells beside it, the click strikes it (aim assist). The aimed cell is preferred, then the neighbours.
2. Otherwise, if the world already knows what the click does there (e.g. a tree is felled), that is done.
3. Otherwise it is a swing at the air: an attack plan marked as a whiff. A whiff strikes only a body in its path. It never strikes the ground nor a non-agent fixture standing there. The swing is still seen: the blade's arc, or the bolt/missile for a ranged weapon. A bare fist gets the label "挥拳" / "Punch"; a held weapon gets a "Swing {instrument}" label. If the weapon is refused (another profession's), the plan's label is the refusal reason.
   - A pickaxe (a tool) or bare hands at ground the world has never seen is a whiff, not an experiment.

**In a fight, unknown uses are not made:**
- A use on oneself (left click with a non-tool held item, e.g. a stone) that the world has never seen, and a right-click use of the held item on a target that the world has never seen, become an idle plan. The label is "战斗中不尝试" / "Not mid-fight", with no "?" and no confirm/unknown marking. Running it does nothing (no act, no modder request).
- The chooser (Alt, or any press with a layer chosen) still asks: its unknown options remain.
- What the world already knows is still done (e.g. right-clicking raw meat on a lit campfire cooks it).

**Out of a fight:**
- A sword or a bow (a weapon that is also not a tool, and not an axe) at bare ground never seen struck is a swing at the air (whiff), nothing is asked, and the ground is unchanged.
- A tool at the ground is still an experiment out of a fight.

**Repeat-swing while the button is held** must not repeat an idle plan.

## Requirements

- `World.fighting(entity)` is true exactly while the entity's last fight tick is within the fight window; the `fighting` rule condition and the snapshot's player `fighting` flag use it.
- In a fight, left click chooses in this order: foe at/beside aim, then known action, then whiff.
- In a fight, an unknown self-use or unknown right-click use yields an idle plan, with label "Not mid-fight"/"战斗中不尝试", with no `unknown` flag, and running it makes no experiment and no act.
- A layer-chosen press and the chooser still ask the world.
- A whiff attack never damages or targets the ground or a fixed non-agent entity. It only hits an actor in its path. It shows the swing arc (melee) or the bolt (ranged) even when nothing is hit.
- `Engine.playerAttack` and `Engine.attack` accept a whiff option, and running a whiff plan passes it through.
- Out of a fight, a pure weapon (weapon, not an axe, with no `tool:*` tag) at unknown bare ground is a whiff and not an experiment.
- The design doc §5.2 and the wiki's Controls and The World Learns pages (both language editions) describe this behaviour.

## Interface

- `World.fighting(e: Entity): boolean` in `packages/engine/src/world.ts`.
- `Plan.whiff?: boolean` in `packages/engine/src/types.ts`: a swing at the air.
- `Plan.idle?: boolean` in `packages/engine/src/types.ts`: a press that is not made (an experiment left for later).
- `Engine.playerAttack(target?: Ref, whiff?: boolean): void` in `packages/engine/src/engine.ts`.
- `Engine.attack(a: Entity, chosen?: Ref, whiff?: boolean): boolean` in `packages/engine/src/engine.ts`.
- New label texts (in controls): "Swing {instrument}" / "挥动{instrument}", "Punch" / "挥拳", "Not mid-fight" / "战斗中不尝试".

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
