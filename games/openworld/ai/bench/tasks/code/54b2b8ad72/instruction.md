# Creating a new project in a language the template has no words in fails with a 400

## What is wrong

The editor's project-switching logic has a guard that refuses to switch a project's source language to a language that no text in the project has words in. Switching to such a language would write the English fallback as that language's words and replace any translation tables the project already has.

The guard is right for an existing project, switched from the Localization dialog. But it is also applied when a new project is made. In the new-project dialog, choosing a source language the template has no words in (for example Japanese for the starter, which has English and Chinese) is refused, the half-made project is removed, and the request ends in a 400.

A new project has no translations of its own to lose. Writing it in that language with the template's own (English) words under it is a legitimate choice, and it worked that way before the guard was added.

## Expected behaviour

- Creating a new project from a template with a `source` language the template has no words in (e.g. `ja` for the starter) succeeds. No error is thrown and the project is kept. Its `game.json` has `languages.source` equal to that language. The words are the template's own (English) words, written under that language so they are ready to be translated.
- Creating a new project with a source language the template does have words in (e.g. `zh` for the starter) still turns the project round as before: `languages` is `{ source: 'zh', translations: ['en'] }`.
- Switching the source language of an existing project to a language no text has words in is still refused. The result carries `refused` set to that language, and the project and its tables are left unchanged.
- Switching an existing project to a language that has words, including partial translations, behaves as before.
- Switching to the language already being the source still changes nothing.
- The switch function accepts an option that asks for the fallback on purpose. With that option, the "no words" refusal is skipped and the switch goes ahead as in the English-fallback case. The new-project path asks for it. The Localization dialog does not.

## Requirements

- `switchSource` accepts an optional third argument `{ fallback?: boolean }`. When `fallback` is true, a target language without words is not refused.
- Without the option (or with `fallback` false/absent), the existing refusal behaviour is unchanged.
- Project creation with a `source` the template has no words in uses that option, and no longer removes the new project or throws a `WorkspaceError` with status 400 for this reason.
- Project creation with a language the template has words in produces the same result as before.
- Existing-project switching via the Localization flow is still refused for a language with no words.

## Interface

- `switchSource(p: Project, to: string, o?: { fallback?: boolean }): { changed: string[]; tables: LocaleFile[]; refused?: string }`, in `packages/format/src/texts.ts`. The `o` parameter is new and defaults to `{}`. The return type is unchanged.

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
