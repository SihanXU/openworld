# The modder's concurrency gate over-admits, and a dry repo episode is not kept as a trial

## What is wrong

Two bugs in `packages/ai/src/modder/pipeline.ts`.

**1. The gate lets more designs run than its limit.** The gate hands out turns for one kind of work, a limited number at a time (the harness's `concurrency.design`, for example 4). When a turn ends, it lowers its running count and wakes the first waiter. The waiter raises the count again only after it resumes, a microtask later. An `acquire` that arrives in that gap sees a free place and enters too, so the waiter and the newcomer both run. With a limit of 4, five designs can be inside at once.

**2. A dry modder's repo episode changes the self-state.** A dry modder is a trial run; detection plays the game's probes through one, and it must keep nothing. `work()` already honours this: it stores the episode in `trials` and returns. `repoEpisode` (the offline profile's default design mode) ignores `dry`. It records the episode, books the skills' use, and queues a reflection, and detection then finds no trial for the request.

## Expected behaviour

**Gate**
- With a limit of 1, one turn inside and one waiting: when the turn ends, and a new `acquire` arrives before the waiter has resumed, the newcomer waits. At no moment is more than one inside.
- Waiters are woken by priority: a lower number goes first (live 0 before offline 1), whatever the order they queued in.
- When a turn ends and someone waits, the place passes straight to that waiter, and the number of turns running stays the same. When nobody waits, the count goes down by one.
- Ending the same turn twice frees one place, once. With a limit of 2, after one turn is released twice, exactly two more acquires succeed immediately and a third waits.

**Dry repo episode**
- A dry modder resolving a world task through the repository path returns the reply as before: the patch when accepted (otherwise null), the outcome, and the episode id.
- The episode is stored in the modder's `trials` under the request id, with its kind and outcome intact (e.g. kind `world-repo`, outcome `accepted`), so detection finds it.
- Nothing else is kept: the rule is not in the library, the self-state's episode count stays 0, no skill use is booked, no reflection is queued (the `reflect` journal stays empty).
- A non-dry modder behaves as before.

## Requirements

- No more turns are inside the gate than `limit()` allows at any moment, including the moment between a turn ending and a waiter resuming.
- A turn passing to a waiter does not change the running count; the count drops only when the queue is empty.
- Priority ordering of waiters and the "release is idempotent" behaviour are preserved.
- In `repoEpisode`, a dry modder records no episode, notes no skill use, logs/queues no reflection, and puts the episode in `trials` keyed by the request id, then returns the same reply shape `work()` returns for a dry run.
- Non-dry behaviour of `repoEpisode` is unchanged.

## Interface

- `Gate` in `packages/ai/src/modder/pipeline.ts`: now exported (`export class Gate`).
  - `constructor(limit: () => number)`
  - `acquire(priority: number): Promise<() => void>`: resolves to a release function; lower priority numbers are served first.
- No other new names. The tests build a `Modder` with the existing `dry` option (`new Modder({ library, state, model, profile: 'offline', dry })`) and read the existing `trials` map.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
