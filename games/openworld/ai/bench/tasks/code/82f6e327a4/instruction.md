# The commit barrier of WorldLibrary does not judge a patch with the story's protected facts or the world's boundaries

## What is wrong

`WorldLibrary.validate` (and so `commit`) runs the patch validator without the story's protected facts and without the "world" flag. A patch that every client would refuse on sync therefore still passes the barrier, enters the shared log, and is counted as accepted. Two kinds of patch slip through:

- A patch that makes the story raise a protected topic itself (for example a rule emitting `notify` with `what: 'topic'` and a protected value).
- A patch that answers a world event (a request whose origin is `'world'`, or, with no origin, a patch whose trigger is `'world'`) by hurting a person (for example a `strike` emitted at the actor).

The repo's own patch validator command has the same gap for the world boundary: it does not hold a world event's answer to the world's boundaries.

Related: the CLI has no way to tell the library what the story's protected facts are.

## Expected behaviour

- A library built with protected fact prefixes (e.g. `['topic.first_seal']`) refuses, on `validate` and `commit`, a patch whose rule raises the topic `first_seal` itself. The result is not ok, the error message includes `the story raises the topic "first_seal" itself`, and a refused commit leaves `seq` unchanged (nothing is logged). The same patch is accepted by a library with no protected facts.
- A request whose `origin` is `'world'` (or, when the request has no origin, whose patch has `trigger: 'world'`) is validated as a world event. A patch answering it with a `strike` at a person is refused with an error matching `a world event may not hurt a person`, on `commit`.
- The same patch answering a player's offer (origin not world) is still accepted; the player's own doing is not a world event.
- Proof caching must not leak verdicts across these conditions: a verdict reached for one world flag or one set of protected facts must not be reused for another.
- A fork of a library keeps the original's protected facts.
- The validator command used on a repo (validate-cli) passes the world flag derived the same way (request origin, else patch trigger).
- The modder CLI:
  - Reads the story's protected facts and gives them to the library. Source order: an explicit world index (`--world <index.json>` or `$LSW_WORLD`); otherwise a project folder's compiled index (a folder with `game.json` and no `bundle.json`); otherwise the `world/index.json` beside/inside a bundle path or folder; otherwise the game's own `protectedFacts` if any; otherwise none.
  - On `serve`, prints the log identity along with the sequence, and prints either the number of protected fact prefixes or a notice that none are known (suggesting `--world <index.json>`), so it is visible that commits are not checked against the story's facts.

## Requirements

- `WorldLibrary` holds a public, assignable `protectedFacts: string[]`, defaulting to `[]`.
- It can be set through a constructor option, and the library's `validate`/`commit` pass it, along with the world flag, to the patch validator.
- The proof cache key includes the world flag and the protected facts.
- `fork` carries over `protectedFacts`.
- validate-cli passes `world` as described.
- CLI facts source and startup output as described above.
- Existing behaviour for libraries without protected facts and for non-world requests is unchanged.

## Interface

- `WorldLibrary` constructor (`packages/modder/src/library.ts`): gains a fourth optional parameter `opts: { protectedFacts?: string[] } = {}`, i.e. `new WorldLibrary(ontology, base, file?, opts?)`.
- `WorldLibrary.protectedFacts: string[]` (public, mutable field), in `packages/modder/src/library.ts`.
- CLI option `--world <index.json>` and environment variable `LSW_WORLD` in `packages/modder/src/cli.ts`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
