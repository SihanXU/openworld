# The claude-code backend treats `deadlineMs: 0` as a 0 ms timeout instead of "off"

## What is wrong

The harness defines a call deadline of `0` as "off" (`agent/src/state.ts`: "0 = off"). The offline profile's calls (escalations, revisions, the editor's asks, which default to that profile) carry `deadlineMs: 0`. The API backend reads that value as "no deadline of its own" and uses its configured timeout instead.

The claude-code backend (`ClaudeCodeModel` in `packages/agent/src/model-node.ts`) does not. It uses `0` literally as a timeout of 0 ms, so every call made with `deadlineMs: 0` fails at once with an error like "model: no answer within 0 ms", before the model has a chance to answer. In practice every offline-profile call on this backend fails.

## Expected behaviour

- `chat(messages, { deadlineMs: 0 })` on `ClaudeCodeModel` does not time out immediately. It waits for the `claude` process the same way as when no deadline is given, and returns the answer when it arrives. For example, if the underlying `claude` binary answers after 50 ms, the call returns that answer's content.
- With `deadlineMs: 0`, the timeout falls back to the model's configured `timeoutMs` if one is set, and otherwise to the default of 180 s.
- A positive `deadlineMs` still sets the timeout for that call, as before.
- An absent `deadlineMs` behaves as before: configured `timeoutMs`, else 180 s.

## Requirements

- `deadlineMs: 0` is read as "off" on the claude-code backend, consistent with the harness's definition and the API backend.
- The fallback order for the timeout is: a positive `deadlineMs`, then the configured `timeoutMs`, then 180 000 ms.
- No change to behaviour for positive or undefined deadlines.
- Retries and other option handling are unaffected.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
