# Mod port takes back a rule the world set aside at run time when the service answers with it again

## What is wrong

When a rule is set aside at run time (`Engine.fault(id, reason, true)` puts it in the state's quarantine and the library marks it as aside), the hole it filled becomes open again, so the next act asks the Mod port a new question. The service still holds that rule and answers with the same one.

What happens today:

- `submit` accepts the answer and takes the rule back into the library.
- The record is settled as `patched` and `failed` is cleared.
- Resolution still skips the quarantined rule, so the event has no outcome.
- The hole's default never runs.
- Every later attempt asks the question again.

The port should treat the rule as refused, not as accepted.

## Expected behaviour

Suppose a question is answered with rule `patch/a`, the rule is then faulted and set aside, and the act is repeated. The leaf is open, so a new question is recorded as `pending`. The service answers with the same patch containing `patch/a`.

- `submit` for that question returns `ok: false`. Its errors say the rule was set aside (the message contains the words "set aside"), and ideally include the recorded quarantine reason.
- The record's status becomes `rejected`.
- The rule is not put back into the library: `lib.rules.has('patch/a')` is false and `lib.isAside('patch/a')` is still true.
- If the question was still pending, the hole's default runs. For the "use" hole in the test world that is the log "Nothing happens".
- The question is failed for the session. Repeating the act does not create another record or ask again.

A rule counts as set aside if its id is in the world state's quarantine or the library reports it as aside. This applies to rule artifacts in any patch the port receives, whether it answers a recorded question or arrives without one. A patch with no set-aside rules behaves as before, including the "already in the library" shortcut for artifacts the library already holds verbatim.

A patch that carries a set-aside rule is refused even when the library already holds the artifact verbatim. The shortcut must not accept it.

## Requirements

- An answer containing a rule whose id is in `world.state.quarantine` is refused.
- An answer containing a rule the library reports as aside is refused, even if the state's quarantine does not list it.
- A refusal returns `ok: false`, and its error text contains "set aside".
- A refusal of a recorded question marks the record `rejected`, runs the hole's default if the question is still pending, and fails the question for the session so it is not asked again.
- A refusal never adds the rule to the library, and never clears the aside mark.
- A refusal skips the placement of the answer and the usual validation, and the answer gets no further processing.
- Patches without set-aside rules go through the existing path unchanged.

## Interface

None.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
