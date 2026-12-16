# Refuse to write a project in a language it has no words in

## What is wrong

Switching a project's source language to a language with no translations rewrites the project in its English fallback. It relabels `game.json` and replaces the existing translation table. For example, switching the starter, which has a 50-row Chinese table, to a language with no words reduces that table to 1 row, and the original words are lost.

The same switch runs when a new project is created from a template in a source language the template has no words for. The new project ends up written in the fallback text, with the template's translations replaced.

The Localization dialog also offers every known language as a target, including ones that have no words.

## Expected behaviour

- `switchSource(project, to)` first checks whether any text in the project has words of its own in `to`. Words can be held in any of these places:
  - a translation table's entries for `to`;
  - an older project's inline per-language words;
  - a thing's `text_<code>` property, where `<code>` is `to`.
- A `text_<code>` value that is empty or whitespace-only does not count as words.
- If some text has words in `to`, the switch behaves as it does today. This includes partial translations, where only some texts have words.
- If no text has words, the switch is **refused**:
  - It returns `refused` set to the target language code and `changed` as an empty list.
  - Nothing is modified: `game.json`'s `languages` is unchanged, the translation tables keep all their entries, and the compiled project is identical to before.
  - This also applies when `to` is declared in `game.json`'s translations but its table is empty.
- Switching to the current source language still does nothing, as before.
- Creating a project in the workspace with a `source` language the template has no words in fails with a `WorkspaceError` with status 400:
  - The message says the template has no words in that language, in the form `the template has no <code> words to write the project in`.
  - The message also states which language the template is written in and which languages it is translated into.
  - The half-made project directory is removed, so nothing is left behind.
- Creating a project in a language the template does have words in (for example the starter's Chinese) still works. The project is written in that language, with the template's language as a translation.
- In the editor's Localization dialog:
  - The "Write the game in another language" dialog offers only languages that have words. These are the project's translation languages plus any languages found in an older project's inline words, excluding the current source.
  - If there are no such languages, it shows a warning toast ("Not translated yet: add a language.") instead of opening the dialog.
  - If the switch is refused anyway, it shows a warning toast saying the language has no words yet and to translate it first. The toast text has a Chinese translation.

## Requirements

- `switchSource` refuses a target language with no words anywhere in the project, and leaves the project and its locale tables untouched.
- The refusal is reported in the return value. It does not throw.
- The `tables` returned on a refusal are the project's existing tables, unchanged.
- A language with any words, even partial, switches as before.
- A declared language with an empty table counts as having no words.
- Workspace project creation propagates the refusal as a 400 `WorkspaceError` and deletes the partially created project folder.
- Creating a project in a language the template does have words in is unchanged.
- The Localization dialog does not offer languages without words, and shows a toast on a late refusal.
- A new user-facing phrase has a Chinese entry in the Chinese string table.

## Interface

- `switchSource` in `packages/format/src/texts.ts` has the new return type `{ changed: string[]; tables: LocaleFile[]; refused?: string }`. `refused` is the rejected target language code, and is present only when the switch was refused.
- No other new exported names.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
