# The frame's damage fx should name who dealt the blow and whether it felled

## What is wanted

The page draws a struck minor monster's reaction (flash, knockback, a burst on felling), but the frame's `damage` fx doesn't carry enough to do so. It names only the victim, the amount, the element and the affinity. The renderer cannot tell who struck (to knock the victim back from them) or whether the blow brought the target to nothing (to play a death animation instead of just removing it).

Add two optional fields to the `damage` fx the engine emits when a blow lands:

- `by`: the id of the one who dealt the blow, when someone did.
- `fell`: true when the blow brought the target's health to nothing.

The same change must keep working a monster's own bare-handed blow: a monster striking with no weapon makes a swing fx naming it. That should be confirmed as holding, not broken.

The bog wisp should also stop wearing a tinted pack sheet and use a sheet of its own (the storm wisp's form in marsh-fire green), registered in the catalogue like the other own sheets.

## Expected behaviour

- A player strikes a wolf with 200 hp for a blow that does not kill it. The frame holds a `damage` fx for the wolf with `by` equal to the player's id. The fx has no `fell` field at all (not `fell: false`). The wolf still exists after the tick.
- A player strikes a wolf with 5 hp for a blow that kills it. The `damage` fx for the wolf has `fell: true`, and the wolf is already gone from the world in that same frame/tick.
- `fell` reflects the real resulting health, i.e. the value after any combat module's adjustment of a lethal blow (a module that lets a creature survive a lethal blow means no `fell`).
- A melee-aggressive wolf with an AI, near the player and with no weapon, produces within a short run of ticks a `vfx` fx whose name starts with `swing:` and whose `who` is the wolf.
- A blow with no attacker, or where the attacker is the victim itself (a fall, hunger, self-harm), carries no `by`.
- Blows that land for nothing (dodged) still emit no damage fx.

## Requirements

- The `damage` fx type in the engine gains optional `by?: Id` and `fell?: boolean`.
- `by` is present only when there is an attacker distinct from the victim.
- `fell` is present (as `true`) only when the resulting health is 0 or below; otherwise the key is absent.
- `fell` is computed from the health actually set, after the combat module's lethal handling, so the fx is emitted after that is known (but the existing fields and the order of other effects stay as they are).
- The runtime may use the new fields to draw the blows (flash, knockback, lunge, felling burst), for creatures other than the player and never bosses; this must not change behaviour for the player, persons or bosses.
- The bog wisp's catalogue entry points to its own sheet, `BogWisp`, in the same way as the storm wisp's.
- Existing engine, runtime and content tests keep passing.

## Interface

- `FxEvent` `damage` variant in `packages/engine/src/types.ts`: `{ t: 'damage'; who: Id; amount: number; element?: string; affinity?: 'weak' | 'resisted' | 'immune'; by?: Id; fell?: boolean }`.
- New sheet `Creature/BogWisp/SpriteSheet.png`, produced by the creature art tool (`games/openworld/tools/src/art/creatures.ts`) via an entry in `CREATURE_SHEETS`, drawn with the storm wisp's form and a green palette.
- Catalogue key `'creature:wisp:bog_wisp'` in `games/openworld/client/src/catalog.ts` maps to the own sheet `BogWisp`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
