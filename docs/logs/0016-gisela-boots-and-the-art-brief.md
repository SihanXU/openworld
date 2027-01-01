# 0016 — Gisela's boots, and an art brief for the round's placeholders

- **Date:** 2026-11-26
- **Status:** done (the boots); the brief is handed to the user, who draws with an online model outside this repository
- **Related:** [0009](0009-the-pilgrim-pedlar.md) (Gisela), [0007](0007-placeholders-register.md) (A1–A9),
  `docs/character-art.md` §4c (a person's own portrait), `docs/looks.md` (looks, the shoes slot)

> **⚠ Placeholders (temporary — to be redone):** none new. A8 (Gisela's portrait) stays a placeholder until her own
> portrait is drawn. Only the boots are fixed here.

## Why

The user asked to see every piece of temporary art from round one in one place. A temporary folder was made outside the
repository: each piece enlarged beside its source, and the five new files at native size. Looking at it showed that
**Gisela's portrait was barefoot**: a pedlar who has walked the pilgrim roads all her life, drawn without shoes. The user
agreed this is out of character. Her map sprite had boots, because the travel outfit's own sprite draws them.

The cause: the look generator gives an adult shoes with a chance of 0.96 (`content/src/looks.ts`), and Gisela's id drew
the other 4%. Her look pins (0009) did not name the shoes slot.

## What changed

- `tools/src/demo/people/gisela.ts`: her look pins `shoes: 'shoes.boots'`, ankle boots. A pedlar is among that part's own
  roles (`gen.roles` includes `peddler`). Her boots' colour is generated: `leather`.
- A side effect: pinning a slot moves the look's colour stream, so her stockings (`legs.hose`, generated) came out
  `moss` instead of `undyed`. Green stockings under the russet coat read well, so they are kept.
- Wiki 人物/吉瑟拉: a history line.
- Register 0007: A8 notes the boots; A9 notes that the catalogue already has a table, a bench and a chair.

## The art brief (outside the repository)

So that the user can have the placeholders drawn by an online model, a prompt was written for each item, with reference
images, in a temporary folder next to the repository (not committed). It follows the cast's briefs (`docs/cast/lumi.md`
§5, Hesper's): Gisela gets a design sheet, an expression sheet and a sprite. Nessa's turnaround is the style reference
and her look portrait (now with boots) is the design reference. The pixel pieces share one style anchor, built from the
pack's own sprites. Results come back into the repository through the usual paths: `portrait.py` for Gisela, and the
`lsw/` files for the pixel art. Each register row is then marked REDONE.

A9 (the residents' table) needs no drawing: `fixture:table`, `fixture:bench` and `fixture:chair` exist. What is missing
is placing them at the residents' meal places on the Held Ground, a map change with a requirement in the demo test.
That is for a gameplay round.

## Found, not changed

Five other people's generated looks have no shoes either (the same 4%). These are pre-existing on the main line and not
this round's:

| Person | Outfit |
|---|---|
| `npc.cass` | `outfit.dress` |
| `npc.ezra` | `outfit.travel` |
| `npc.wynn` | `outfit.pinafore` |
| `npc.lucan` | `outfit.vestment` |
| `npc.roderick` | `outfit.gambeson` |

Some may be meant to be barefoot (a penitent, a child at home); none of their records says so. For the team: pin shoes
where it is out of character, or lower the no-shoes chance for roles that travel or fight.

**Done 2026-11-26 (0025):** four given shoes by who they are; Ezra, a penitent, kept barefoot on purpose.

## Results (run here, Node 22)

| Check | Result |
|---|---|
| `vitest run games/openworld/tools/test/looks.test.ts` | 24 passed |
| `npm run typecheck` | passes |
| Her portrait and sprites rendered with `tools/src/art/looks/review.ts`'s functions | boots on both |
| `npm run wiki:check` | passes: Chinese 0 errors, English 0 errors and the one older warning (水车磨坊's alias) |
