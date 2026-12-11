# 0024 — Round two closed: what was checked

- **Date:** 2026-11-26
- **Status:** round two built (0018–0023); the closing checks below. **The full suite was not run** (the user stopped it:
  it takes hours; targeted checks while building).
- **Related:** [0017](0017-round-two-plan-the-ground-runs-itself.md) (the plan and its outcome), 0018–0023

> **⚠ Placeholders (temporary — to be redone):** none new here. The round added A10 (the ditch's tile) and A11 (the
> waterwheel's picture); D2, D3 and A9 are REDONE (register [0007](0007-placeholders-register.md)).

## What round two built

| Log | Item |
|---|---|
| 0018 | the rule condition `count … in: 'area'` (engine) |
| 0019 | W3 the irrigation ditch |
| 0020 | D2 the waterwheel turns the millstone |
| 0021 | R1b the herd keeper milks and gathers eggs (shearing deferred) |
| 0022 | A9 the table on the map (the meal places moved off the field) |
| 0023 | D3 Gisela's pack grows with the chapters |

## Checks (run here, Node 22)

| Check | Result |
|---|---|
| `npm run typecheck` | passes (after all six items) |
| `npm run check:world` (two game days, headless) | passes; the world would have asked: [] |
| `npm run coverage` | 247,102 combinations; no form or target lost an answer; baseline refreshed (0020) |
| `npm run wiki:check` | Chinese 0 errors, 0 warnings, 0 red links; English 0 errors, one older warning |
| `npm run schema` | regenerated (0018, 0021) |
| Targeted tests | `around` 3; `ditch` 4; `groundworks` 14; `resident-feed` 22; content + client + economy 61 files, 719 (after 0020); `migrations` (merchants) 2; `demo` H6, H9, the witness check + `residence` 11 — all passed |
| The whole `npm test` | **not run** (stopped by the user's choice, 2026-11-26) |

## Not checked by the targeted runs

These were not run after the round's last changes:
- the tools suite as a whole: names, cells, yield, coverage, and the rest of `demo.test.ts` (the map moved six anchors
  and added three tables);
- the AI package's tests beyond the economy test.

Run the whole suite before this round goes into a PR.
