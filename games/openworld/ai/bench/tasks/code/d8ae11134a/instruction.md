# The auditor's deterministic probe should flag any participant's number that rises on every use as a farm

## What is wrong

The modder's auditor has a deterministic probe (no model) that repeats the scene's act with the patch and without it, and reports a "farm" when the patch lets the actor gain something again and again that the world did not. Today it counts only the actor's experience and fullness (and things made) as gains.

A farm on any other participant's number goes unseen. For example, a patch that makes a stone's `power` grow by 2 every time the stone is used is a farm, yet the probe returns nothing for it. Such a farm is found only when a model is in the loop.

## Expected behaviour

The probe watches the numeric properties of the act's participants, meaning every thing named by the scene's event (its host and its roles), and reports a farm for each number that:

- rises on every repetition of the act with the patch, and
- does not rise on every repetition without the patch.

Cases that matter:

- **Stone use.** A stone is used on a dead tree, and the base rules leave that undefined. A patch defines it so that each use adds 2 to the stone's `power`. The probe returns exactly one finding, of kind `farm`. Its title says the act, done repeatedly, raises that thing's `power` every time. The finding should be replayable: it carries the same steps and an expectation that the named number reaches the value it had at the end of the probe's run.
- **Capped rise.** The same patch, but `power` is capped at 2 (so it rises once and then stops). The probe returns no findings. A number that does not rise on every repetition is not a farm.
- **Already caught or already rising.**
  - A number that also rises on every repetition without the patch is not reported.
  - The actor's experience or fullness, when the existing gain check already reported them as a farm, is not reported a second time.
- **A number the thing did not have before** counts as starting from 0, so its first appearance counts as a rise.
- Only numbers of the event's participants are watched. Other things in the scene are ignored.
- Repetition is judged across every act of the run. Rising on only some of the acts is not enough.

To make this possible, `run` accepts an optional watch. It is called once with the freshly built scene before any step, and once again after each act has been done. The probe uses it for both the patched and the unpatched runs.

## Requirements

- `probe` reports a farm for each participant number that rises on every act with the patch and not on every act without it.
- The finding's kind is `farm`. Its title contains "power every time" for the stone example, in the form "the act done N times raises <key>'s <name> every time (+<total rise>)".
- Each finding includes the probe's steps and an expectation on that number, along with evidence showing the run with the patch (and without it when that run is available).
- The two existing checks (things made, actor experience and fullness) keep working, and no finding is duplicated between them and the new one.
- A capped, one-time rise yields no findings.
- `run` stays compatible with every existing call that omits the new argument.
- The watch is invoked with the engine before the steps begin and after each act, and does not change the run's outcome.

## Interface

In `packages/modder/src/audit.ts`:

- `run(sc: Scenario, onto: Ontology, lib: RuleLibrary, setup?: ScenarioEntity[], steps?: AuditStep[], watch?: (eng: Engine) => void): Run`: the existing function with one new optional trailing parameter, `watch`. It is called with the engine once before the steps and once after every act.
- `probe(req, onto, base, patched)` keeps its signature. It now also returns farms on participants' numbers.

No other new public names. The test imports `probe`, `stationFromRules` and `withPatch` from `packages/modder/src/index.ts`; these must be exported from there (as `probe` and `withPatch` already should be if they are not).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
