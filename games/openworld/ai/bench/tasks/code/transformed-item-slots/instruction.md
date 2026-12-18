# Keep a changed item in the same slot

Something in my inventory changes form, but I have to press another key to see it. Update it right away and keep it in the same slot.

## What is wrong

Two related problems arise when something the player carries turns into something else while remaining the same thing (same id, different type). Examples: a fish cooked in the hand, food spoiling in the bag, a held bucket being filled, a timer turning a held thing into another.

1. **The UI does not redraw.** The toolbar, the carried (held) icon, the bag tab, the chest panel and the pockets panel decide whether to redraw by comparing signatures built from each item's id and count. A transformed thing keeps both, so the display stays stale. For instance, a fish cooked in the hand still shows as raw in the toolbar until another slot is chosen.

2. **The bag's per-tick check misses the change.** The check that notices what changed in the bag without any input (`Controls.keep`) compares only the ids of carried things. When a thing changes with no input (spoiled in the bag, or turned into another by a timer while held), its stack key changes but its id does not. The slot keeps the old key, so the thing appears missing from the bag until the next input triggers a resync.

## Expected behaviour

- A held fish (`item/food/fish/raw`) transformed to `item/food/fish/cooked` outside any input: after one tick, the slot that held it contains the fish's new stack key, and the fish is still the held item.
- A raw meat (`item/food/meat/raw`) in the bag transformed to `item/food/meat/cooked` outside any input: after one tick, its slot contains its new stack key; it is not dropped or shown as gone.
- Cooking a fish in the hand updates the toolbar, the carried icon, the bag tab, and the chest and pockets panels immediately, without needing another slot to be selected.
- If nothing carried has changed (same ids, same stack keys, same counts), no extra resync or redraw happens.

## Requirements

- The bag's per-tick change detection must treat a change of any carried thing's stack key (in the contents or the held item) as a change, as it does a change of id or membership.
- After such a change, the next tick must resync so that each slot holds the current stack key of its thing, and the held item stays held.
- The item icon cache signature must change when an item's stack key (or, absent that, its type) changes, in addition to the existing id and game-owned decoration inputs.
- The chest panel's signature must reflect the stack key of the player's slotted items, not only their id and count.
- The pockets panel's signature must reflect the stack key of the player's inventory items, not only their id and count.
- Behaviour for unchanged carried things must remain as before.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
