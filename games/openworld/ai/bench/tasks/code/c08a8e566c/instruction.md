# Swap inventory right-click bindings: plain right-click opens the context menu, Shift+right-click picks up half

## What is wrong

In the inventory sheet, right-click on a bag slot currently picks up half of the stack (rounded up), and Shift+right-click opens the item's use / equip / drop context menu. This is the wrong way round. The context menu is the primary right-click action and should stay on plain right-click; the half-split is the less common action and should sit behind the Shift modifier. The on-screen help text and an item tooltip describe the current (wrong) bindings and must be corrected as well.

## Expected behaviour

Right-clicking an inventory slot that holds an item:

- **Shift held:** if nothing is currently picked up, pick up half of the stack, rounded up. A stack of 5 of `stone` becomes a carried pick-up of 3, with `sourceCount` 5 (so 2 stay in the slot). The carried item follows the cursor as before. The context menu is not opened. If something is already picked up, Shift+right-click does nothing further (it does not open the menu or change the pick-up).
- **Shift not held:** the use / equip / drop context menu opens at the cursor, as the existing menu does. Any current pick-up is cleared (not left active) when the menu opens. No half is picked up.
- Empty slots: right-click does nothing, with or without Shift.
- A single item or a non-stackable piece of equipment picked up via Shift+right-click is picked up whole (count 1, source count 1).
- After a Shift+right-click pick-up, a left-click on another slot places it exactly as before, e.g. a move request for the split of 3 out of a source of 5 from slot 1 to slot 0 for `stone`. Stale-frame handling, rejection handling and the organize button behave as they did when the split was triggered by plain right-click.
- Left-click behaviour (pick up and place/swap a whole stack) is unchanged. World right-click and chest-panel bindings are unchanged.

Text:

- The inventory help string (English and Chinese) must say: right click → use, equip or drop menu; Shift+right click → pick up half (rounded up). The rest of the help text is unchanged.
- The fishing rod tooltip's line about applying bait from the bag must say "right-click the rod in your bag" rather than "Shift+right-click the rod in your bag", in both English and Chinese, since applying bait from the bag goes through the ordinary context menu.

## Requirements

- Plain right-click on a non-empty inventory slot opens the context menu and does not start a half-split pick-up.
- Shift+right-click on a non-empty inventory slot with nothing picked up starts a rounded-up half-split pick-up and does not open the context menu.
- Shift+right-click while an item is already picked up leaves the state unchanged and does not open the context menu.
- Downstream behaviour after a split pick-up (placing, swapping, stale frame checks, move result handling, organize) is unchanged.
- The default browser context menu is still suppressed for right-clicks on slots.
- The help text and the fishing rod tooltip match the new bindings in both languages.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
