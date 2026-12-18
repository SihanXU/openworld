# A monster that gives up a chase while its foe is still about should show a "?"

## What is wanted

The "!" says when a monster takes a foe up, but nothing says when it lets one go. A wolf turning back at its leash looks the same as one about to come round. A monster that was chasing and gives up while a foe of its is still on the map should show a "?" over its head, the way the "!" is shown, as a cue that it has lost its foe.

This is a new kind of fx event, drawn by the HUD like the "!". It is not a new mood, because a mood is a face every portrait would need.

## Expected behaviour

- A monster whose state was `chase` and is no longer `chase` (it went back home, or idle), while at least one living foe of it is still on the map in hand, pushes one `lost` fx naming it. Typical causes: the foe is out of its sight, or past its leash.
- It does so at most once in five seconds (the same wait as the "!"). If the monster loses the foe, finds it, and loses it again several times within that window, only the first loss shows a "?". Once five quiet seconds have passed, a later loss shows one again.
- Nothing is shown when:
  - the monster fled (state `flee`) and then stops chasing or fleeing, i.e. it was not chasing;
  - all of its foes are down (hp 0 or less), or none is on the map;
  - the monster is an NPC, a boss, or a companion (as for the "!").
- Like the "!", this is tracked for the map in hand only; changing the active map resets what is remembered.
- In the HUD, a `lost` fx pops a "?" over the monster's head exactly as the "!" is drawn (same element, style, and 0.9 s duration). The "!" still appears as before.

Example: a wolf chasing a foe; the foe's sight of the wolf drops to 0, the wolf stops chasing → one `lost` fx for the wolf. The foe is seen again, then lost three times within the next 36 ticks → no further `lost`. After five quiet seconds, seen and lost again → one `lost`.

## Requirements

- A `lost` fx is emitted only on the transition out of `chase`, and only if a living, hostile, on-the-map foe remains.
- Rate limit: no more than one `lost` per monster per five seconds (50 ticks, the same constant as the "!" wait).
- No `lost` for a monster that was fleeing, or whose foes are all down.
- The existing "!" behaviour (emitted on taking a foe up after five seconds without one) is unchanged.
- Tracking is cleared when the active map changes.
- The HUD draws "?" for `lost` and "!" for the surprised emote through the same mechanism.
- Update the docs (creatures doc, and the wiki rule page) to describe the rule.

## Interface

- `FxEvent` in `packages/engine/src/types.ts` gains a variant: `{ t: 'lost'; who: Id }`.
- No other new public names. (`Hud`'s private alert helper takes the glyph to draw, in `packages/runtime/src/ui/hud.ts`.)

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
