# The anthropic backend treats `deadlineMs: 0` as a 0 ms timeout instead of "off"

## What is wrong

The agent harness defines a call option `deadlineMs` of `0` as "off" (see the comment in `agent/src/state.ts`: "0 = off"). The offline profile's calls carry `deadlineMs: 0` for exactly that reason, and the openrouter backend already reads it that way.

The anthropic backend (`packages/agent/src/anthropic.ts`, `AnthropicModel.chat`) passes the value straight through as the SDK request timeout. A deadline of 0 therefore becomes a 0 ms timeout, and every call made with the offline profile on this backend fails immediately with "Request timed out". The claude-code backend had the same defect and has been fixed separately. Anything that defaults to the offline profile (escalations, revisions, the editor's asks) is broken on the anthropic backend.

## Expected behaviour

- `chat` called with `deadlineMs: 0` does not impose a zero-length timeout. It behaves as if no per-call deadline were given and uses the backend's configured timeout, which defaults to 180 s when none is configured.
- A call whose server answers after a short delay (e.g. 50 ms) with `deadlineMs: 0` returns that answer rather than failing with a timeout.
- A positive `deadlineMs` is still used as the request timeout, as before.
- When `deadlineMs` is absent, the configured `timeoutMs` is used, and if that is absent too, 180 s, as before.
- If `deadlineMs` is 0 and `timeoutMs` is configured, the configured `timeoutMs` applies (not the 180 s default).
- The retries option is unaffected.

## Requirements

- `deadlineMs: 0` on the anthropic backend is read as "off" and falls back to the configured timeout, then to 180 s.
- Positive deadlines, absent deadlines, and `retries` keep their current behaviour.
- The returned content for a normal successful response is unchanged.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
