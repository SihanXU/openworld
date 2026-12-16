# The validator lets a player-started chain write the story's protected facts

## What is wrong

`validatePatch` is meant to enforce design.md §5.11: only the story's own rules write its protected facts (the facts whose keys fall under `ctx.protectedFacts`). Today the check is too narrow in two ways.

1. A learned `setProp` or `addProp` of a protected key on a resident (the story) is refused only when the validation context says it is a world event (`ctx.world`). A chain started by a player that hands the story something (for example a learned rule at the `core/handle` hole on `resident/story`) is not checked. Such a rule can therefore learn to set a protected fact such as `ford.crossed`.
2. Two other ways of writing a story fact are not checked at all:
   - a learned rule's `facts` op, which keeps whatever facts the triggering event carries, protected ones included;
   - an `emit` whose params hand the story a protected fact, using a param key of the form `fact.<key>`.

## Expected behaviour

Using protected prefix `ford.`:

- A learned rule on the story containing `setProp` with key `ford.crossed` is refused, whether or not `ctx.world` is set. The error message mentions `ford.crossed`.
- The same holds for `addProp` with key `ford.crossed`.
- A learned rule containing a `facts` op is refused when the context has any protected facts. The error message mentions `facts`.
- A learned rule containing `emit` (for example impulse `handle`, to `story`) with a param `fact.ford.crossed` is refused. The error message mentions `ford.crossed`.
- A learned `setProp` of a key that is not protected (for example `stones.used`) is still accepted, with no errors.

## Requirements

- The protected-fact check on `setProp`/`addProp` of a resident's props applies to every learned rule, regardless of `ctx.world` or who started the chain.
- A `facts` op in a learned rule yields a validation error when `ctx.protectedFacts` is non-empty. When there are no protected facts, it is not refused for this reason.
- An `emit` op with any param key beginning `fact.` whose remainder is a protected fact yields a validation error that names that fact.
- Each error message identifies the offending fact or op (`ford.crossed`, `facts`) so it can be matched.
- Patches that touch only non-protected facts continue to validate cleanly.
- Existing validation behaviour (including the existing world-event restrictions and topic checks) is otherwise unchanged.

## Interface

None. The change adds no new names; it alters the behaviour of the existing `validatePatch` exported from `@openworld/engine`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
