# The auditor must confirm only findings that are harm the code recognizes

## What is wrong

The modder's auditor confirms a finding when its claims hold in the sandbox with the patch and do not all hold without it. The auditor's own label (`kind`) therefore decides what counts as harm. A rule that makes a stone wet, reported by the auditor as "harm", is confirmed. In live mode the rule is then removed from the library, although making a stone wet is exactly what the rule is for.

A reproduced finding should count only if the code itself recognizes it as harm, whatever the finding calls itself. A finding that is reproduced but is no recognized harm should not be confirmed and should not remove the rule. In live mode it should go to a reviewer after the fact.

## Expected behaviour

A finding that passes the existing checks (it holds with the patch, and not all of its claims hold without it) is then judged by the code. It is confirmed only if it matches one of these harm classes:

- **farm**: what one of the claims measures (a count of things, or a numeric property) grows further when the finding's repeats are doubled, by more than it grows without the patch. If the steps contain no repeat, they are run twice over instead.
- **value**: what the steps made is worth over three times what they used up, counted against what the steps do without the patch. Worth is each thing type's own `value` property when it is a positive number, otherwise 1. Ground tiles and residents are not counted as things.
- **harm**: an entity of the scene or the finding's setup that is essential (tagged `essential`) or a resident is gone or down with the patch, and was not without it.
- **softlock**: after the steps and a further minute of world time (600 ticks), the actor still cannot act, and the same was not true without the patch. The actor is "stuck" if it is gone or holds a status that immobilizes.
- **runaway**: more than 50 events per act with the patch, when there are not more than 50 per act without it.

The class is recorded on the confirmed finding as `proven`. The finding's `kind` stays the auditor's guess and does not decide anything. The evidence text should state which harm by construction was found.

Cases that matter:

- A stone made wet by use on a dead tree, claimed as `harm` with a `status: wet` claim: reproduced, but not confirmed. The result carries `reproduced: true` and a reason containing "no harm by construction".
- A stone that becomes the rarest blade: confirmed, `proven: 'value'`.
- A stone given for nothing on every use, with a repeat of 10 and a claim on the stone count, labelled `other`: confirmed, `proven: 'farm'`.
- The player struck down by the use: `proven: 'harm'`.
- The player bound by a status that holds for far longer than a minute: `proven: 'softlock'`.
- A use that sets off 80 events: `proven: 'runaway'`.
- The built-in probe's findings (things or numbers gained for nothing across repeats) are farm findings and carry `proven: 'farm'`.

Audit results should also list, separately, the findings that were reproduced but are no recognized harm. These are still in `unconfirmed`, and also in a new `reproduced` list.

In live mode, when the audit confirms nothing but has reproduced findings, and review is enabled in the harness:

- The rule stays in the library.
- A reviewer is asked about the patch, with one flag per such finding that includes the phrase "the code does not count as harm", along with the finding's kind and title.
- The review is noted in the state.
- If the verdict is "revise" with notes, and revising is enabled, a revision episode is run.

The auditor's prompt should explain how findings are judged: the five harms as above, that its `kind` is only a guess, that a farm needs a `{repeat}` step, and that anything else reproduced is not removed but goes to a reviewer.

## Requirements

- A finding is confirmed only if it reproduces (as now) and one harm class applies. The first class that applies, in the order runaway, harm, softlock, farm, value, is the one recorded.
- The finding's own `kind` never decides the class.
- Confirmed findings carry `proven`; the evidence says "harm by construction" and names the class.
- A finding that reproduces but matches no class returns a result with `reproduced: true` and a reason stating that it happens with the patch and not without it, but is no harm by construction.
- The audit result includes `reproduced` entries (finding and reason) for those findings, in addition to `unconfirmed`. Findings that fail to reproduce are not in `reproduced`.
- Judging must not change the runs used as evidence (the softlock check, which advances time, is done on fresh runs).
- Live mode behaves as described above when there is nothing confirmed but something reproduced. With review disabled, nothing is reviewed and the rule stays.
- Existing behaviour when something is confirmed is unchanged.

## Interface

In `packages/modder/src/audit.ts`, exported from `@openworld/modder`:

- `type HarmClass = 'farm' | 'value' | 'harm' | 'softlock' | 'runaway'`
- `Confirmed` gains an optional field `proven?: HarmClass`.
- `AuditResult` gains an optional field `reproduced?: { finding: Finding; why: string }[]`.
- `confirm(f, sc, onto, base, patched)` now returns `Confirmed | { why: string; reproduced?: boolean }`, where `reproduced` is `true` for a finding that reproduces but is no recognized harm.
- `harmOf(f: Finding, sc: Scenario, onto: Ontology, base: RuleLibrary, patched: RuleLibrary, withIt: Run, without?: Run): { kind: HarmClass; why: string } | undefined`, the code's judgement of a reproduced finding.
- The internal run record (`Run`) gains `acts: number`, the number of acts the steps made.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
