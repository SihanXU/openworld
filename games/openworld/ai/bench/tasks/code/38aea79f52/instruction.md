# A log-only answer to a hole whose default changes the world is wrongly treated as "narrates only" and skips the audit

## What is wrong

The modder decides whether a patch "only narrates" in order to skip the auditor. It does this by looking only at the leaves of the patch's own rules: if every effect is a narration op (`vfx`, `say`, `log`, `emote`), the patch is considered harmless.

That misses a case. A rule that answers a hole replaces the hole's default where it answers. Some holes have defaults that change the world, for example:

- `core/break`: its default drops the contents and destroys the thing.
- `core/broken`: its default is the story's fallback.

A log-only answer to such a hole cancels what the world would have done (the pot does not break, the story does not fall back). Today that answer is classed as harmless narration, so the audit is skipped even though it changes the world.

## Expected behaviour

`changesNothing` takes the default of the hole the rule answers, as an optional second argument. The default is the one carried by the modder request (`ModRequest.hole.default`).

- A rule whose leaves are all narration, with no hole default given (or a default that is itself only narration, such as a `log`), changes nothing: `true`.
- The same rule given a default that contains a non-narration effect (e.g. `dropContents` and `destroy`, or `fallback`): `false`, because the answer cancels what the default would have done.
- A rule whose tree leaves every case open (only an undefined/hole-like leaf, no `do` leaf) replaces nothing, because the default still runs. It changes nothing even if the hole's default does something: `true`.
- A rule with any leaf containing a non-narration effect still changes something: `false`, whatever the default.

The patch-level check (`narratesOnly`) passes the request's hole default to `changesNothing`. A patch whose log-only rules answer a hole with a world-changing default is therefore audited, in all three places where the pipeline consults it: the blocking audit before shipping, the blocking audit in the other path, and the non-blocking background audit (where the journal records "narrates only" for skipped patches).

The reviewer's "changes nothing" flag is unchanged and keeps reading the rule alone, with no default.

## Requirements

- `changesNothing(rule, holeDefault?)` accepts an optional list of effects for the default; omitting it behaves as an empty default (so existing one-argument calls keep their meaning).
- It returns `false` if any leaf of the rule holds an effect outside the narration set (`vfx`, `say`, `log`, `emote`). For a hole leaf, its own `default` effects count.
- If every leaf only narrates, it returns `true` when the hole default only narrates (or is empty/absent).
- If the hole default does something, it returns `true` only when the rule has no `do` leaf (it answers nothing, so the default still runs), and `false` otherwise.
- `narratesOnly` takes the request and uses `req.hole?.default`. All three pipeline call sites pass the request.
- The reviewer's flag that a rule "changes nothing" continues to evaluate the rule alone.
- A patch with a non-rule artifact is still never "narrates only".

## Interface

- `changesNothing(r: Rule, holeDefault?: Effect[]): boolean`. This is the existing function in `packages/modder/src/derive.ts`, exported from the modder package index, with a new optional second parameter. `Effect` is the engine's existing effect type.
- No other new public names. `narratesOnly` is internal to `packages/modder/src/pipeline.ts` and gains a `req: ModRequest` parameter.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
