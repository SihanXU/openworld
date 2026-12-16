# Validator must be total over malformed conditions; a learned condition that throws at run time is its rule's fault

## What is wrong

Conditions in a rule's tree (and selectors inside them) are checked for their keys but not for the shape of their values. Two kinds of failure follow.

1. **The validator throws.** A condition such as `{ all: { ... } }` (an object where a list is expected) makes `validatePatch` throw. `restoreLibrary` throws too, because it calls `validatePatch` on each saved learned rule. A bad patch or a bad save should produce a refusal, not an exception.
2. **The validator accepts conditions that throw later.** Conditions such as `{ weather: null }`, `{ param: null }`, `{ hour: null }` and `{ exists: null }` pass validation. When the rule runs, evaluating the condition throws. The exception is uncaught during resolution, and the offending rule is never set aside, so it can fail again on every event.

## Expected behaviour

**Validation**
- `validatePatch` never throws, whatever the patch contains. Anything it cannot check comes back as `{ ok: false, errors: [...] }`, with an explanatory error message.
- A condition or selector whose values are of the wrong shape is refused with an error naming where the problem is. Examples that must all be refused:
  - `{ all: <object> }` and `{ any: 'x' }` (not lists)
  - `{ weather: null }`, `{ param: null }`, `{ hour: null }`, `{ exists: null }`
  - `{ same: 'actor' }` (the pair conditions `same`, `leads`, `owns` and `knows` need a list of 2 roles)
  - `{ prop: { role: 'host', key: 'hp', bounds: { gt: null } } }` (a bound's limit must be a finite number, or a number read from a role's property or from the event's params)
  - a selector with `tags: 7` (the list fields must be lists of strings)
- Well-formed conditions are still accepted as before.
- `restoreLibrary` drops a saved learned rule whose condition is malformed, reporting it through the existing "dropped" callback, and does not throw. Entries in the saved rule list that are not objects at all are skipped without throwing.

**Run time**
- When a learned rule's tree is evaluated and one of its conditions throws, resolution must not throw. The walk ends at an open leaf (that case is undefined) at that condition, and the resolution reports which rule owns the condition and why (a reason mentioning that a condition could not be read).
- The engine's dispatch sets that rule aside at once (quarantine, with a reason mentioning "condition"). The hole's default then runs, for example the "Nothing happens" log in the test scene. Later events do not throw either.

## Requirements

- `validatePatch` is total: it returns a result for any input and never throws.
- The condition check covers the value shapes read when a condition is evaluated, for the following:
  - **lists and objects:** `all`, `any`, and every object-valued condition;
  - **roles and relations:** `rel.how`, `has.status`, `has.tag`;
  - **property and param keys:** `prop.key`, `param.key`;
  - **bounds:** `prop.bounds` and `count.cmp`, including each limit;
  - **simple values:** `chance` (number in [0, 1]), `hour` (`{from, to}` finite numbers), `night` (boolean), `topic` (string), `weather` (list of strings), `outdoors` (`true`).
- The selector check covers the types of `type`, `id`, `tags`, `notTags`, `status`, `notStatus` and `props`.
- `restoreLibrary` neither throws on a malformed learned rule nor keeps it. It tolerates non-object entries in the saved rules.
- Evaluating a learned tree catches a throwing condition and attributes it to the learned rule that owns that condition.
- Only learned rules are affected. A condition in a base rule's tree is not caught or attributed.
- The resolution result carries an optional fault: the id of the rule and a reason string.
- Dispatch quarantines the faulting rule immediately, and the hole's default runs for that event.
- An already-quarantined rule keeps behaving as before.

## Interface

- `Resolution.fault?: { rule: string; reason: string }`, an optional field on the `Resolution` interface in `packages/engine/src/rules.ts`. It is set when a learned rule's condition throws during resolution.
- No other new names are used by the tests. `validatePatch` and `restoreLibrary` keep their signatures.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
