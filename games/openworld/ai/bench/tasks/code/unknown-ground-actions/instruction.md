# Ask about unfamiliar tool use on bare ground

I tried my pickaxe on grass and got neither a response nor a hint. When the game has no rule for a tool and terrain, let it ask what should happen.

## What is wrong

With a pickaxe in hand, a left click on the grass does nothing, and the tip shows no left-click line (only the right-click "mine the grass?" line). A tool's left click is meant to be its use. A rule added without agreement makes a primary action (left click) at bare ground the world has never seen struck produce no plan at all, even for a tool. That rule should not apply to tools.

## Expected behaviour

The primary action (left click) with something held:

- **A tool (e.g. a pickaxe) at bare ground where the world has never seen that use** (e.g. a pickaxe on the grass) yields a `use` plan with the held item as instrument and the ground cell as target, marked as unknown (an experiment), just as the right click does. The tip marks it as an unknown act ("?") and a press asks the world.
- **A weapon swung** is likewise its use wherever it lands, including where the world has never seen it.
- **Bare fist (nothing held) at bare ground the world has never seen struck** still yields no plan, as before. Clicking around empty-handed asks the world nothing.
- **A swing on oneself** still yields no plan (e.g. an axe at one's own cell).
- **Non-swinging held things** (e.g. bread) still offer no chooser choices on primary; the chooser (Alt) for a weapon at ground still offers choices.
- Holding the button down must still never repeat an unknown act.

## Requirements

- A primary action with a tool held, aimed at bare ground the world has never seen struck, returns a plan with `key: 'use'`, instrument the held item, target the ground cell, and `unknown: true`.
- A primary action with an empty hand at such ground returns no plan.
- A primary action aimed at oneself returns no plan, as before.
- Existing targeting order is unchanged: someone struck first with nothing in hand, never a loose thing lying there then; someone one talks to only with the blade drawn.
- Auto-repeat while the button is held does not repeat an unknown act.
- Documentation (the design document's controls section, the wiki's controls page, and the controls doc comment) states the new rule.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
