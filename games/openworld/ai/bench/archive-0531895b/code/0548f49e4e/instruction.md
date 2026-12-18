# Editing a large project recompiles everything: let the compiler and the store reuse what has not changed

## What is wrong

In the editor, working on a project of about a thousand maps (tens of thousands of things) is very slow.

- Every pause in editing compiles the whole project again from scratch, even though one file changed. The compiler clones its input, applies the locale tables to every file, merges the ontology, and checks the rules each time.
- Saving makes the store treat the project as changed, so what was compiled is thrown away and the whole project is compiled again after every autosave, though nothing in the project changed.
- Lists the panels ask for (the files of a folder, a map's file by id, the locale tables) are rebuilt on every call, and a panel asks hundreds of times.
- A brush stroke serialises the changed file twice for every cell.
- The map mode's left panel (the palettes and the tree of all the maps, each row with a small picture) is built again at every cell of a stroke and at every refresh, though what it shows has not changed.

## Expected behaviour

**Compiler.** `compile(project)` works as before. `compile(project, keep)` takes a cache and a predicate saying which files are as they were since the cache was filled.

- With a fresh cache the result is equal to `compile(project)` without one, and the cache is filled.
- Called again with nothing changed, the result is equal to a plain compile. The maps in it are the very objects the earlier compile returned (same identity). The merged ontology is equal to the earlier one.
- A map file changed (and reported as not the same): that map is made anew and the result equals a plain compile of the changed project. Other maps keep their identity from the earlier result.
- A locale table changed: every file's texts are localized anew (for example a map's name gains the new translation) and the result equals a plain compile.
- A rules file changed: the rules' problems are found anew (a rule with a host type that does not exist is reported), and the result equals a plain compile.
- An ontology part changed: the ontology is merged anew (a newly added type appears in the compiled ontology), and the result equals a plain compile.
- A change to game.json, or to the set of table, ontology or rule files (one added or removed), invalidates what depends on it.
- Without a cache, the given project is never written to, and the result shares nothing with it. A project with no translations is also handled correctly. With a cache, the result may share parts with earlier results and is treated as read-only.
- Compiling a single map (`compileMap`) returns a map that shares nothing with the project and does not clone the whole tables.

**Store.**

- `compiled()` returns the same object while nothing changed.
- After the whole project is compiled once editing rests, maps that did not change are the same objects as in the previous whole compile, and the changed map is a new object with the edit.
- `save()` tells the listeners `'saved'` and leaves the unsaved count at 0. It does not count as a change: the next `compiled()` returns the very same compiled object as before the save.
- After a person's file is changed, `compiled()` returns a new compiled project equal to `compile(store.project())` from scratch.
- Store reads: lists of a folder and a map's file are kept per revision. The store reports a revision that grows with every change, and the revision at which a file last changed. A change to an unnamed or several files counts for every file.
- Within one stroke, the changed file is serialised once per cell. Undo behaviour is unchanged: a stroke is still one undo step.

**Editor panels.**

- The tree of maps is built once and moved into each new panel while the maps (ids, names, sizes, region, start map, project) are as they were. It marks the open map. A click on a map row opens that map.
- The small map pictures, and the palettes' pictures, are painted as they scroll into view, the first rows at once. Where there is no way to watch visibility, they are all painted at once.
- Map mode draws its left panel again only when what it shows has changed: the tool and its choices, the map's kind and ground characters, the game's characters, the catalogue, the ontology, the language, the number of maps. The quick-events panel is drawn at every change.
- The locale tables the editor reads are kept per store revision.

## Requirements

- `compile` takes an optional second argument, a keep (`cache` plus `same(file)`); every output with a keep equals the output without one for the same project.
- A file is reused only when `same(file)` holds for it. The cache for ontology and rules' problems is also invalidated when game.json or the set or identity of the relevant files changes.
- Maps and other parts of an unchanged file are reused by identity across compiles with a cache.
- The compiler does not clone its whole input a second time; anything the world takes from an unlocalized project is copied.
- The per-cell terrain check in the validator does not spread each row into an array.
- Store: the compile goes through a cache and treats the files changed since the last whole compile as not the same. `'saved'` does not invalidate the compile. Undo and redo are unaffected.
- Editor: left panel redraw, tree mounting, lazy picture painting and locale-table caching are as described above.

## Interface

- `packages/format/src/compile.ts`
  - `interface CompileCache` (extends `LocaleCache` and `CheckCache`; also holds the kept merged ontology). A fresh cache is `{ files: new Map() }`.
  - `compile(project: Project, keep?: Keep<CompileCache>): Compiled`
- `packages/format/src/texts.ts`
  - `interface LocaleCache { files: Map<string, Localized>; tables?: string[] }`
  - `interface Keep<C = LocaleCache> { cache: C; same: (file: string) => boolean }`
  - `applyLocales(p: Project, keep?: Keep): Project`
  - `filesSame(now: string[], then: string[] | undefined, same?: (file: string) => boolean): boolean`
  - `localeProblems` also accepts an optional `keep`.
- `packages/format/src/check.ts`
  - `interface CheckCache { rules?: { files: string[]; problems: Problem[] } }`
  - `checkProject(p, made, keep?: Keep<CheckCache>)`
- `packages/editor/src/app/store.ts`
  - `Store.revision: number` (getter)
  - `Store.revisionOf(file: string): number`
- `packages/editor/src/app/mapTree.ts`
  - `mountTree(ctx: Ctx, slot: HTMLElement, open: (id: string) => void): void`
- `packages/editor/src/app/thumbs.ts`
  - `whenInView(root: HTMLElement, canvases: HTMLCanvasElement[], paint: (cv: HTMLCanvasElement) => void): void`
- `packages/format/src/index` re-exports `CompileCache` (used as a type by the store).

## Where you work

The repository is in `/app`, with its dependencies installed: a rule-based game engine and its game, in TypeScript, tested with vitest (`node node_modules/vitest/vitest.mjs run <test file>`). Change the code under `packages/` and `games/` so that the issue is resolved. Your change is judged by tests you are not shown: they replace the test files of the same paths, so tests you write yourself are for your own use.
