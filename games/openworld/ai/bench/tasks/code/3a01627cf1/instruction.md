# Only a question about a researched thing is answered privately; private names kept apart from the shared library

## What is wrong

Once a save has researched anything (an NPC recipe research, a kind of its own), every later question from that save is answered on the save-private path, whatever it is about (a stone, a door). Consequences:

- None of that save's answers reach the shared library or the modder's memory again.
- Each such question rebuilds and revalidates the save's whole library first.

Also, a save's own rules and the shared library's rules can meet under the same name. The client works around this with a "public shadow" that keeps colliding shared entries aside. That workaround is complicated and should not be needed.

## Expected behaviour

**Which questions are the save's own.** A question is answered for that save alone only when at least one of these holds:

- one of its things (the host, or any role) is of a kind the save researched (including a kind whose ancestry includes one), or
- one of its things has a status that only the save keeps, or
- its hole is in a rule that only the save keeps.

Every other question is answered for everyone: shared, recorded in the shared library and in the modder's memory (episodes written), and designed from the client's workspace *without* what only the save knows (its researched kinds, its save-only rules and statuses). Example: a save holds an invention, and asks about an ordinary stone's use. The answer is an ordinary shared patch (no save scope), the shared library gets its rule, the invention does not enter the shared library, and one episode is recorded.

**Private names.** 
- Rules of a save-only answer are named `patch/save-<n>/…` (`<n>` a hex tag, e.g. `patch/save-0123abcd/sickle-care`), with the original `patch/` prefix replaced by this. Every reference to the rule inside the same patch (the hole keys `<rule>#<path>`, and so on) follows the new name. Example: a private answer for rule `patch/sickle-care` yields `patch/save-<hex>/sickle-care`.
- A researched kind is named `<prototype>/invention_<id>`.
- The shared library refuses any patch that adds a rule, kind or status whose id is a `patch/save-…` name or contains `/invention_`, with an error saying the name is one only one save may hold. A copy of the library made to answer one save's question is exempt.
- A save-only answer may not create new kinds or statuses. If the model's answer contains any artifact other than rules, the result has no patch, outcome `failed`, and a diagnostic saying an answer for this save alone may not make new kinds or statuses. New-kind creation is switched off for such questions. Nothing is written to the shared library.

**Client.**
- The "public shadow" mechanism for colliding shared entries is removed. Loading, splitting the shared part from the save and syncing no longer carry it.
- A shared log entry (patch, rule removal, kind removal, status removal, including the rules a patch replaces) that names a private name is passed over, not submitted, with a warning that says "a shared log entry naming what only a save may hold is passed over".

## Requirements

- Questions touching what only the save knows are answered privately; all others go the shared route, using a workspace stripped of the save's own rules, researched kinds, local kinds and statuses (including those named by its save-only rules' own records).
- A shared answer, for a save that has researched things, is accepted, added to the shared library and remembered by the modder.
- Private answers never enter the shared library or the modder's memory; their rules have the `patch/save-…` names and stay scoped to the save. Revisions pointing at a private rule use its new name.
- The shared library refuses private names as above; the private-answer copy of the library may hold them.
- Private answers refuse non-rule artifacts as above.
- The kind-naming infix and the private-rule prefix are defined once and shared by the engine, the service and the game's worker, so every place uses the same text.
- Client code for the public shadow is removed; a log entry with a private name is skipped with the warning, for all four entry shapes.
- Behaviour for saves without private knowledge is unchanged.

## Interface

In `packages/engine/src/research.ts` (exported from `@openworld/engine`):

- `INVENTION: string` = `'/invention_'`
- `PRIVATE_RULES: string` = `'patch/save-'`
- `isPrivateName(id: string): boolean` — true when `id` starts with `PRIVATE_RULES` or contains `INVENTION`.

In `packages/ai/src/library/library.ts`:

- `WorldLibrary.forOneSave: boolean` (default `false`) — when true, `validate` does not refuse private names.

In `packages/runtime/src/learned.ts`:

- The `Kept` type is `{ types: Set<string>; statuses: Set<string> }` (no `shadow`); `withKept`'s `kept` result is `{ types: string[]; statuses: string[] }`.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
