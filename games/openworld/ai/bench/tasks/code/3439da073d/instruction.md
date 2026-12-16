# The world keeps running while a craftsperson thinks over an idea; the player may walk away and the answer is kept

## What is wanted

Talking a new craftable item over with a craftsperson (the research panel) currently freezes game time for the whole 20–40 s the craftsperson thinks. That should change:

- While a craftsperson is thinking over the player's last idea, the world is not paused by the talk or the panel.
- The player may leave the panel (Back, then Goodbye) while the question is still being thought over. Leaving must not cancel the question.
- When the answer arrives after the player has walked away, it is kept for that craftsperson, and the HUD message line says an idea is ready (or that a problem occurred, if the answer is a problem).
- Talking to that craftsperson again takes the kept answer up where it was left. If they are still thinking when the player returns, the panel shows that they are still thinking and does not start afresh.
- The window must tell the rest of the UI when the thinking begins or ends, because a paused world sends no frames by which the window could be resynced.

## Expected behaviour

- Panel open, a question pending for the craftsperson being talked to: the window reports `thinking` as true. Closing the panel does not cancel the outstanding request, `thinking` becomes false (the panel is closed), and the pause state is re-evaluated. Closing again (the talk ending after Back and Goodbye) still does not cancel while the question is pending.
- Panel open, nothing pending: closing ends the talk as before, cancelling the outstanding actions.
- The busy state of the panel changing (thinking starting or stopping) triggers the same re-evaluation of the pause. Each change notifies once.
- An answer (reply or problem) arriving for a craftsperson the player is not currently talking to (panel closed or other craftsperson):
  - clears that craftsperson's pending mark;
  - is kept for that craftsperson, keyed by their id;
  - is announced via the message-line hook, with a flag saying whether it was a problem (`unreachable` → problem true; an ordinary reply → false);
  - after that, since nothing is pending any more, the next close ends the talk as before (cancelling).
  - A reply that means the thing was made needs no keeping and no announcement.
- Showing the panel for a craftsperson with a kept answer displays that answer and discards the keeping. Showing it for the craftsperson still thinking restores the "still thinking" state. Showing it for anyone else starts afresh: cancels, drops all kept answers, and clears pending.
- On the worker side, an answer that arrives after the player has walked away is still delivered as long as the same game is loaded and the request is the current research session; it is no longer dropped for the player being out of reach. The talk itself does not stop time while the talked-to craftsperson is the one thinking.
- The announcement names the craftsperson (from the latest frame, with a generic fallback) and is said in the current language, English and Chinese.

## Requirements

- Time is not stopped by an open research panel or dialog while the craftsperson thinks; all other pause causes (menus, choosers, dev console, death screen, intro) are unchanged.
- Closing the panel while a question is pending does not cancel, does not lose the question, and notifies the pause hook.
- A late answer is kept and announced, not shown to a closed panel, and not lost.
- Late answers are still discarded when the session was replaced or a different game is loaded.
- A made result is neither kept nor announced.
- Starting a talk with someone unrelated to any kept or pending answer resets the keeping.

## Interface

In `packages/runtime/src/ui/research.ts`, class `ResearchWindow`:

- `get thinking(): boolean` — true when the panel is open and the question pending is for the craftsperson being talked to.
- `announce?: (who: string, problem: boolean) => void` — optional hook called when an answer arrives for a craftsperson not currently talked to (`who` is the entity id; `problem` is true if the answer is a problem).
- `changed?: () => void` — optional hook called when the thinking begins or ends, on panel close, and whenever the busy state changes, so the pause is re-synced.
- Private state the tests set or read directly: `pending?: string` (id of the craftsperson being thought over for) and `kept: Map<string, research message>` (kept answers by craftsperson id). Existing members `root`, `who`, `waiting`, `actions` are also relied on.
- Methods `close()`, `receive(m)` and `busy(value)` keep their names; `busy` is called privately and must call `changed`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
