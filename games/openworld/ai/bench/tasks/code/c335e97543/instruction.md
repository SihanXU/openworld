# Model backends: 0 means "off" for hedge and deadline, hedged calls must time out, provider errors inside a 200 must be errors, and tool-free Anthropic calls must not send tool blocks

## What is wrong

Several edge-case bugs in the model backends (`packages/ai/src/models/`):

1. **`hedgeMs: 0` on the OpenAI-compatible backend sends a second request at once.** The rest of the harness (and the other backends) reads 0 as "off". For example, `npm run latency -- --no-hedge` at the find and create stages (which pass a `deadlineMs`) doubles the cost under a "no hedge" label.
2. **`deadlineMs: 0` combined with a hedge fails every call at once** on the OpenAI-compatible backend. The claude-code and anthropic backends already read 0 as "no deadline".
3. **A hedged call with no deadline has no timeout at all.** If both requests stall, the caller hangs forever.
4. **A 200 response whose choice carries an error** (e.g. OpenRouter's upstream provider failure) comes back as an empty answer and can win the hedge race against a real answer, so neither the hedge nor the retries help.
5. **A reply's `ms` does not reflect the time the caller waited.** For hedged OpenAI-compatible calls it leaves out the hedge wait and failed tries. For claude-code it leaves out the failed tries before a successful retry. Latency reports show e.g. 35 ms for a 400 ms wait.
6. **Anthropic: a call that offers no tools after a tool conversation** (the design stage's last call, after its tool rounds, e.g. `converse` / FINALIZE) sends `tool_use`/`tool_result` blocks. The Messages API refuses these in a request that defines no tools, so the call fails.

## Expected behaviour

**OpenAI-compatible (`OpenAICompatModel.chat`)**
- `hedgeMs: 0` (with or without a deadline): exactly one request is sent, with no hedge.
- `deadlineMs: 0` with a non-zero `hedgeMs`: the call behaves as if there were no deadline. A reply that arrives (e.g. after 50 ms with `hedgeMs: 5000`) is returned normally, not failed immediately.
- A hedged call with no deadline (hedge set, `deadlineMs` unset or 0): each try ends at the configured `timeoutMs` (default 180 s). With `timeoutMs: 300`, `hedgeMs: 50`, `retries: 0` and a server that never answers, the call rejects shortly after 300 ms instead of hanging.
- An HTTP 200 whose body has an error at the top level, or whose first choice has an `error` or `finish_reason: 'error'`, is a thrown error (not an empty answer). In a hedged call, if the first request ends this way and the second later returns a real answer, the real answer is the result; retries also apply to such errors.
- On the hedged/deadline path, a reply's `ms` is the wall time from the start of the call until it returned, including the hedge delay and any retries. A call hedged at 400 ms whose second request answers 30 ms later reports `ms` ≥ 400 (and the `Meter` log entry's `ms` likewise).

**claude-code (`ClaudeCodeModel`)**
- The returned `ms` is the time the caller waited, including failed tries before a successful retry.

**Anthropic (`AnthropicModel.chat`)**
- When a call offers no tools (no `tools` option) and the message history contains assistant tool calls and tool results, the request must contain no `tool_use` or `tool_result` blocks; the history is sent as text instead, so that the call succeeds. Example: a first call with tools returns a tool call; the history is extended with the assistant turn (with its `toolCalls`), a `tool` message, and a user message; the next call with `{ json: true }` and no tools returns its answer successfully.
- Calls that do offer tools keep sending tool blocks as before.

## Requirements

- `hedgeMs: 0` is "off" on the OpenAI-compatible backend; a single request is sent.
- `deadlineMs: 0` is "no deadline" on the OpenAI-compatible backend, also when a hedge is set.
- Every try in a hedged call is bounded by the configured `timeoutMs` (default 180 000 ms) when no deadline is given.
- A 200 response carrying a provider error (top-level `error`, choice-level `error`, or `finish_reason: 'error'`) raises an error, so hedging and retries take over; an error reply never wins the hedge race against a real answer.
- `ms` on a reply from the hedged/deadline path of the OpenAI-compatible backend, and on claude-code replies, is the total time the caller waited (hedge and retries included).
- On the Anthropic backend, a call with no tools never sends `tool_use`/`tool_result` blocks; tool calls and results in the history are conveyed as text (assistant turns and tool results kept in sensible user/assistant turns, with tool call ids, names and arguments still visible in the text).
- Calls with tools, and calls on the plain no-hedge, no-deadline path, keep their existing request bodies and outcomes.

## Interface

None

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
