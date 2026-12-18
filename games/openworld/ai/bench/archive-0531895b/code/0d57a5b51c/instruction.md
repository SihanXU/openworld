# The player's own model is not heard by the engine's first probe: calls over the engine's port must wait for the game to be handed in

## What is wrong

On the hosted game, when the player has kept a model in the browser (Options → "Your model", shown as "in use"), the engine behaves as if there were none. Every hole takes its default, and the panel reports "today: 0 calls". The player's model is never called.

The page hands the player's modder (`LocalModder`, running in a worker) two messages at start without waiting between them: first the game (`game`), then the engine's port (`link`). Handling `game` has to open the player's saved state from the browser's database, which takes a task or more, and only after that is the modder over the game made. Meanwhile the `link` message is handled, and the engine's first `health` call arrives on the port before the modder exists. `health` therefore answers `{ model: null }`.

The engine probes only once and keeps the answer. On hearing "no model" it sets no provider and never asks again. The player's model stays unused until they choose a model with a different name.

## Expected behaviour

- With a model kept in the store (e.g. provider `openrouter`, model `a/b`, with a key), if `game` and `link` are handed to the modder one right after the other without awaiting, and the store answers a task later (as IndexedDB does, not within a microtask), the first `health` call over the linked port answers `{ model: 'a/b' }`, not `{ model: null }`.
- This holds however the game and the port race at the start: any call over the engine's port is answered only once the game has been handed in and the modder made over it.
- If handling the game fails (for example the self-state cannot be opened), calls over the port must still be answered eventually. They must not hang forever.
- Behaviour when there is no kept model is unchanged: `health` still answers `{ model: null }`.
- Existing behaviour of the modder (key handling, saving, calls to the chosen service) is unchanged.

## Requirements

- Every call answered over the engine's port waits for the `game` message to have been fully handled (self-state opened, library and modder built) before it is answered, in addition to waiting for the modder's own stored state to load.
- The wait ends when handling of `game` finishes, whether it succeeds or throws, so the port can never be left hanging by a failed `game`.
- The order the page uses (game posted before any port) is assumed; no change to the page or the message protocol is needed.
- The existing tests of the own modder continue to pass, and the type check of the runtime package passes.

## Interface

None. No new names are added; the fix changes the behaviour of the existing `LocalModder` in `packages/runtime/src/localModder.ts`, using its existing `handle` method with `game` and `link` messages.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
