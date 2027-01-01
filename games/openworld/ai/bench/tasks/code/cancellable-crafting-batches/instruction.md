# Make large crafting and shop orders cancellable

I hit “Make all” with enough supplies for over 99 batches. It stops at 99, and while it's running I can't cancel. Fix that for crafting and bulk shop transactions.

## What is wrong

The crafting panel's "all" button and bulk sales in a shop stop after 99 executions, even when the player carries far more material. For example, 666 logs should become 1332 planks and 1678 sunfish should sell for 10068 coins, but only 99 recipes are executed.

Running a large batch in one go also blocks the browser worker. There is no progress display, no protection against overlapping batch requests, and no way to stop a batch when the owning menu is closed or changed.

## Expected behaviour

**Engine, batch size**
- Making "all" of a recipe performs as many recipes as the *initial* carried materials allow, with no fixed cap of 99.
  - 666 logs with an axe in hand → 666 recipes, 1332 planks, 0 logs, and the axe (a tool, not consumed) is still carried.
  - 1678 sunfish sold at a trade stall → 1678 sales, 0 fish, exactly 10068 coins, and the pickup effects sum to 10068.
- An explicit smaller limit is still honoured (limit 7 with 150 logs → 7 recipes, 143 logs left).
- A recipe that returns its own ingredient, or one that costs nothing, must still terminate. A recipe taking 1 log and returning 2 logs, with 3 logs carried, runs exactly 3 times (6 logs at the end). A recipe with no needs runs exactly once.
- A batch can be run one recipe at a time as a stepwise sequence. It first reports `{ done: 0, total }`, then after each completed recipe reports `{ done: n, total }`. `total` is the batch size fixed at the start. Closing the sequence early keeps everything completed so far; a later "make all" then continues with what remains (150 fish, stop after 37 → 113 fish left and 222 coins; resuming sells the remaining 113 for 900 coins total).
- A recipe is only counted as completed if its input was actually consumed. If an act is refused (e.g. the stall disappears mid-batch, or a required tool is no longer carried), the batch stops at once and the refused attempt is not counted. Already completed recipes stay.
- Recipes with invalid needs (non-positive or non-integer counts) or that cannot be crafted at the start produce no steps.

**Browser worker / UI**
- "Make all" runs in short worker turns using the same scheduling as chest/bag transfers, reporting progress to the UI through the frame message. While a batch runs, game time is paused as for transfers.
- A second craft request, or a chest/bag transfer, while a batch is running is ignored (no overlapping operations). A new batch is also ignored if no game is loaded.
- A batch is cancelled when: the owning menu or panel is closed, the menu is opened onto another tab, the journal is opened, the game is restarted, the world is unpaused, or the game asks a question / a mod is asking. Cancelling keeps what was completed. This must work even if the first progress frame has not yet reached the UI, so the menu sends the cancel request unconditionally on close/open/open-journal.
- While a batch is in progress, the crafting, shop and station panels show a progress line (done/total, with a hint that closing the panel stops it), in English and Chinese, and the craft buttons (including "all") are disabled. The progress is part of what makes the panel redraw.
- For a recipe with no needs the panel offers one execution rather than zero.

## Requirements

- No fixed 99 cap on "make all"; the size is bounded by the initial materials (or by an explicit limit).
- Self-returning and need-free recipes terminate as described.
- Completed work is preserved on cancel, on refusal and on early close of the stepwise sequence; refused attempts are not counted.
- The queue used for transfers can also carry craft batches, reporting progress tagged as crafting rather than chest/bag.
- Craft batches do not overlap with each other or with transfers.
- Closing/opening the menu or journal always sends a cancel request to the worker.

## Interface

- `Controls.craftSteps(r: Recipe, most?: number, at?: Id): Generator<{ done: number; total: number }, void>` in `packages/engine/src/controls.ts`. `most` defaults to unlimited.
- `Controls.craftAll(r: Recipe, most?: number, at?: Id): number` — existing; default `most` changes from 99 to unlimited.
- `TransferQueue<From extends string = 'chest' | 'bag'>` and `TransferProgress<From extends string = 'chest' | 'bag'>` in `packages/runtime/src/transferQueue.ts` become generic over the progress source tag; `enqueue(steps, from: From, valid)` and `progress: TransferProgress<From> | undefined` use it. `TransferQueue<'craft'>` must work.
- `MenuSend.cancelCraft(): void` in `packages/runtime/src/ui/menu.ts`, called by `Menu.close()`, `Menu.open()` and `Menu.openJournal()`.
- `Menu.crafting?: TransferProgress<'craft'>` in `packages/runtime/src/ui/menu.ts`.
- Worker protocol (`packages/runtime/src/protocol.ts`): new `ToWorker` message `{ t: 'cancelCraft' }`; the `frame` `FromWorker` message gains optional `crafting?: TransferProgress<'craft'>`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
