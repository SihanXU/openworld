# The benchmark

A benchmark of agents that extend this world. It has four tracks, one for each kind of thing the project's own
authors make: a rule, a change to the code, a piece of content, a picture. Every task is something the authors
actually made, taken out of the world. The agent is asked to make it again, and the authors' own version is the
reference solution.

The code is in `games/openworld/ai/src/bench/`, the tasks in `games/openworld/ai/bench/tasks/<track>/<id>/`, and
`npm run bench` is its command line (§9). The numbers in this document are those of the build recorded in
`games/openworld/ai/bench/reports/`. §10 lists what is not done yet.

## 1. What is measured, and what is not

One question per track, each about a deliverable that can be checked:

| Track | The agent delivers | The question |
|---|---|---|
| `rule` | a rule in the world's rule language | Can it write the rule that gives a stated outcome, inside the validator's limits? |
| `code` | a change to the engine's or the game's TypeScript | Can it resolve an issue in this codebase without breaking what worked? |
| `content` | a map of the world, as data | Can it build a place that the engine can load and walk, with the features asked for? |
| `art` | a 16x16 icon | Can it draw a named thing in the style of the set it joins? |

Three things the project also evaluates stay outside the benchmark, because they measure the world or the modder,
not an agent on a task:

- the world's own measurements (scale, open-endedness, play cost, persistence): `tools/src/eval/`, the paper's §7.2;
- whether an answer to an undefined situation is plausible to people: `ai/src/eval/controlled.ts`, the paper's §7.1;
- the coder's score on outside task pools (`bench/pools/`, `bench/fresh/`): other people's tasks.

Rework after feedback is not a track of its own. It is a mode of the `content` and `art` tracks (a second round
with the reviewer's notes), planned in §10.

## 2. Tracks and splits

A split is a family of tasks inside a track that shares a construction and a grader.

| Track | Split | Source | Grader | Tasks | Status |
|---|---|---|---|---|---|
| rule | `spec`: an authored rule taken out, its outcome stated in words | held out | validator, replay, state comparison | 41 | built |
| rule | `open`: an undefined situation, no outcome given | `rulebench.json` (200), §7.1 (30) | plausibility, by people and a model | 0 | not packaged: no reference solution |
| code | `history`: a commit of this repository | `ai/tasks/history` | hidden tests, fail-to-pass and pass-to-pass | 125 | built |
| code | `engine`: hand-written engine tasks | `ai/tasks/engine` (2) | hidden test | 0 | not converted: no reference solution |
| content | `map`: an authored map taken out | held out | engine map trial, stated features, judge | 44 | built |
| content | `thing`: a new item with its uses, wired into the world | to be authored | engine state, judge | 0 | planned |
| art | `icon`: an authored 16x16 icon taken out | held out | program checks, judge | 50 | built |
| art | `set`, `animation`: several pictures that must agree | to be authored | cross-picture checks, judge | 0 | planned |

`npm run bench -- stats` prints the tasks by track, source, difficulty and system from the task files.

## 3. The task format

A task is a directory in Harbor's task format, the format of Terminal-Bench 2, so any harness that runs Harbor tasks
runs these:

```
<track>/<id>/
  instruction.md          what the agent is told
  task.toml               schema_version 1.4: [task], [metadata], [agent], [verifier], [environment], artifacts
  meta.json               the same facts for this repository's own tools
  environment/Dockerfile  the agent's image, and the files it is built from
  solution/solve.sh       the reference solution: an oracle agent runs it
  tests/test.sh           the verifier: writes /logs/verifier/reward.json and reward.txt
  tests/...               the hidden scorecard and references
```

Rules every task follows:

- **The answer is not in the image.** The repository is public and every reference is in it, so each Dockerfile
  builds the agent's image from a stage that holds the repository and copies out only what the agent may see. A rule
  task's image has the engine and the world repository, not the game's content. An art task's image has no assets.
  A code task's image is the repository at the commit's parent, without its history. The agent has no network
  (`network_mode = "no-network"`).
- **The verifier does not run in what the agent left.** `environment_mode = "separate"`: the verifier gets a fresh
  copy of the image and only the paths listed in `artifacts` (a rule task: `rules/patch`, `types`, `statuses`). The
  hidden tests are put in `/tests` after the agent has finished.
- **The grader is pinned.** `metadata.commit` is the commit the image is built from, grader included.
- **A canary.** `task.toml`, `solve.sh` and `test.sh` carry a canary string, so the data can be kept out of
  training corpora and its presence in one can be tested.

The same grader runs without a container: `validate` (§7) builds the workspace with the function the Dockerfile
calls, and grades with the function `test.sh` calls.

## 4. How the tasks are made

Each track is built by a script from the world as it is, and reports its funnel: how many candidates there were,
and how many were left after each filter. `npm run bench -- build --track <t>` rebuilds a track.

### 4.1 Rule (`build/rule.ts`)

The coverage sweep (`tools/src/coverage.ts`) lists every situation of the world and the rule that answers it. For
each authored rule that answers some situation specifically, the builder takes the rule out and asks:

1. Is the situation now undefined (does the event reach an undefined leaf, so that a request is raised)?
2. Does the rule change the world there (a status, a number, a thing made or gone), and not only say something?
3. Laid back in as a patch, does the rule itself pass the verifier?

| Stage | Left |
|---|---|
| authored rules that answer a situation specifically | 104 |
| whose situation is undefined without them | 73 |
| that change the world there | 48 |
| that pass the verifier as a patch (tasks) | 41 |

A rule fails step 3 when the authors' rule does something a learned rule may not (it sends the game's own news, or
leaves a leaf open with a default of its own). Those are dropped: a task whose reference cannot pass is not a task.

The instruction states the outcome exactly. It lists, for up to three scenes, every change to the world one tick
and twenty ticks after the event: who became what, gained or lost which status, which numbers moved by how much,
what appeared and what is gone. The scenes are in the workspace (`cases/<n>.json`). What the rule says or shows is
the agent's to choose and is not compared.

The verifier (`tracks/rule.ts`) places the rule as the game would, holds it to `validatePatch` (schema, ontology,
host-only writes, the economy, the protected story), checks that the event is now defined, and replays each scene:
the list of changes must equal the reference's.

This split measures writing a rule to a specification. Whether an outcome is the right one for the world is a
different question, with no single answer, and belongs to the `open` split and to people.

### 4.2 Code (`build/code.ts`)

The tasks are the commits that `ai/src/ladder.ts` mined from this repository's history and validated: a commit is
kept when its test changes fail before its code changes and pass after, in three runs of each. The issue was
written by a model from the commit, with a check that it does not leak the change.

| Stage | Left |
|---|---|
| commits the ladder validated (fail-to-pass and pass-to-pass stable over 3 runs) | 125 |
| whose change to the code is a patch (tasks) | 125 |

By the ladder's rungs (the size and spread of the change): 3 at R1, 23 at R2, 46 at R3, 53 at R4. The commits are dated 2026-09-30 to 2026-10-14.

The environment is the repository at the commit's parent. The reference solution is the commit's change to the code.
The hidden tests are the commit's test files, as whole files: the verifier (`tracks/code-verify.ts`) writes them
over whatever the agent left at those paths, runs them with the repository's own vitest, and requires every
fail-to-pass test to pass and every pass-to-pass test to still pass. The verifier is one file with no imports of
this package, because it runs inside a commit that is older than the benchmark.

### 4.3 Content (`build/content.ts`)

The world's hand-made maps come from `buildFord()` (`tools/src/demo/world.ts`, what `npm run gen:world` writes). Each
is reduced to the form the engine's map trial accepts (`trialCreationMap`, `packages/engine/src/creationMaps.ts`):
the rows of terrain characters and each thing on a tile. State, contents, people, heights and portals are dropped.

| Stage | Left |
|---|---|
| authored maps (hand-made: not the overworld, not the backdrop) | 113 |
| of a usable size (each side 7 to 32 cells, 4 to 64 objects) | 68 |
| that pass every program check themselves | 64 |
| that are not nearly the same as one already kept (tasks) | 44 |

The size bounds are the trial's own limits (32 cells a side, 64 objects), which removes every village and outdoor
map: 34 of the 44 tasks are interiors, 5 dungeons, 5 fields. The last stage removes repeats: the game stamps small
houses from a few shells, and one of each is kept.

The agent is told what the place is (its name, kind, region, where its ways out lead) and what it must have, in
exact terms: a size range, and up to eight minimums derived from the authors' map. For objects, the five most
frequent families (a type id cut to three parts) each with at least half the authors' count. For terrain, the three
widest that cover more than 5% of the map, each with at least a third of the authors' cells. The workspace holds
`MAP.md` (the file format, the terrain characters, how the trial walks a map, what a reviewer looks for),
`objects.tsv` (the types that may be placed), `world.json` (the ontology and terrain table the verifier boots its
engine from, so the agent can run the same checks), and two other maps as examples.

The verifier (`tracks/content.ts`) holds no game content: it boots an engine from `world.json` alone. It checks that
the file has the chunk's shape, that every terrain character and object type is known, the size, the engine's
trial (the map is walked from its entry, and every object must be reached), the stated minimums, and that the map
is not a copy of an example. A judge then looks at a plan of the map beside the authors' own (§5.2).

The minimums are deliberately loose, so that many maps satisfy them. The cost is that a walled box with the
required objects in a row passes every program check. Whether a map is a place is the judge's question, which is
why this track has no result without one.

### 4.4 Art (`build/art.ts`)

Each 16x16 item icon that the client's catalogue names and a type of the world uses is taken out.

| Stage | Left |
|---|---|
| 16x16 icons the catalogue names | 53 |
| that a type of the world uses | 50 |
| that pass the program checks themselves (tasks) | 50 |

The agent is told what the thing is (its name, its place in the type tree, its tags), reads `ART.md` (the rules a
program checks, the things a reviewer looks for, the two file formats) and is shown six icons of the set, the
nearest by type. An icon that is nearly the one asked for (a recolour) is never shown.

The verifier (`tracks/art.ts`) checks by program: the file reads, it is 16x16, every pixel is clear or opaque, 24 to
224 pixels are drawn, 2 to 12 colours, the largest connected part holds at least 85% of the drawing, and it is not
a copy of an icon it was shown. The bounds contain every icon of the game's own set (3 to 11 colours, 55 to 171
pixels, one part). When all of these hold, a vision-language model answers a checklist (§5.2).

## 5. Scoring

### 5.1 Checks, reward, metrics

A grade is a list of checks. Each check has an id, a pass or fail, what was observed, and a basis: the reason the
check may cost a submission its reward.

| Basis | Meaning |
|---|---|
| `instruction` | the instruction asks for it in so many words |
| `universal` | it holds for anything the world accepts (the validator, a map that can be walked) |
| `reference` | the reference does it and the instruction states it (an outcome, a test) |
| `art_bible#<rule>` | a named rule of `ART.md` |
| `judge` | an answer of the judge model |

The reward is 1 when every check passes, and 0 otherwise. There is no partial credit in the reward. Numbers that
describe a submission without deciding it (the share of cases matched, the silhouette's overlap with the reference,
the judge's score) are written beside the reward as metrics in `reward.json`.

### 5.2 The judge

A program decides everything a program can decide: behaviour, format, reachability. A vision-language model is
asked only about presentation, in the `art` and `content` tracks, and only after every program check has passed.

The protocol (`judge.ts`): the judge is shown labelled pictures (the submission enlarged, the set it joins, the
authors' version) and a checklist of yes-or-no questions, each with its basis. It answers each with pass or fail
and one sentence. A question it does not answer, or a reply that is not JSON, counts as a fail. The reward is 1
when the share of passes reaches the scorecard's bar (all of them, for now).

The judge is any OpenAI-compatible endpoint that takes images, named by `BENCH_JUDGE_URL`, `BENCH_JUDGE_KEY` and
`BENCH_JUDGE_MODEL`. No provider or model is written into the code. Without a judge a grade is `pending`: its
program checks stand, and its reward is not a result.

A judge is not trusted until it is measured (§10): on the references (which it must pass), on the break cases that
only a judge can catch (a clean drawing of the wrong thing), and against people on a sample.

### 5.3 People

Human evaluation is planned, not built. Two uses: validating the judge (agreement between the judge and raters on
the same checklist, against the agreement between raters), and a pairwise preference between a submission and the
reference for the paper's headline art and content numbers.

## 6. What a task must prove before it counts

`npm run bench -- validate` runs three checks on every task, without a container:

1. **The reference passes.** `solve.sh` is run in a fresh workspace and graded: reward 1, or, where a judge decides
   and none is configured, every program check passes.
2. **Nothing fails.** A fresh workspace with nothing submitted is graded: reward 0, with a program check failing.
3. **Each break is caught.** Every track lists ways to spoil a correct submission, each with the check that must
   then fail: a rule that says something and changes nothing, an edit to the world's own rules, an icon with a
   backdrop or scattered pixels or copied from the set, a code file left unparsable. The reference is spoiled each
   way in turn and graded: reward 0, and the named check fails.

`npm run bench -- lint` checks the format of every task directory. The package's tests
(`games/openworld/ai/test/bench.test.ts`) build tasks from the current world and run the same three checks, so a
change to the world that breaks a task fails CI.

The build of 2026-12-13 (`reports/validity-<track>.json`):

| Track | Tasks | Reference passes | Nothing fails | Breaks caught |
|---|---|---|---|---|
| rule | 41 | 41 | 41 | 164 of 164 |
| content | 44 | 44 (program checks, judge pending) | 44 | 396 of 396 |
| art | 50 | 50 (program checks, judge pending) | 50 | 450 of 450 |
| code | 125 | validated by the ladder when mined (3 runs before and after). Re-run under this harness: 1 task (`161b8f4b44`: passes, nothing fails, 1 of 1), the rest in progress | | |

The checks have already found one bad task family. Two icons (feed and fertilizer) are recolours of each other, so
each was shown as a style example for the other: the answer was in the workspace, and the reference was refused as
a copy. The builder now never shows an icon that is 75% or more the same as the one asked for.

## 7. Contamination

The repository is public. Every reference is in it: the authored rules, the icons, the maps, and the commits the
code tasks are made of. A model trained after a task's date may have seen its answer. What is done about it:

- the agent's image never holds the answer, and the agent has no network;
- task files carry a canary string;
- a task records its source commit and date, so results can be split by whether the task is older than a model's
  training cut-off.

What is not done: a private split. Tasks written for the benchmark and kept out of the public repository are needed
before a leaderboard claim is made on the held-out splits.

## 8. Reporting

- Report each track on its own. There is no total score: the tracks have different graders and different sizes.
- Run each model at least three times per task and give the mean with a 95% interval.
- Give cost and wall time beside the score.
- For `art` and `content`, name the judge model and give its agreement with people.
- Say which tasks postdate the model's training cut-off.

## 9. The command line

```bash
npm run bench -- build --track rule        # make a track's tasks, print and record the funnel
npm run bench -- lint                      # the format of every task directory
npm run bench -- validate --track art      # reference passes, nothing fails, breaks are caught
npm run bench -- stats                     # tasks by track, source, difficulty, system
npm run bench -- workspace --track rule --env <task>/environment --out <dir>
npm run bench -- grade --track rule --tests <task>/tests --work <dir> --out <dir>
```

`gradeSubmission` in `harness.ts` grades what an agent left in a directory the way the verifier does: a fresh
workspace, with only the task's artifacts copied in.

## 10. Not done yet

What a reader should not assume from the numbers above:

1. **No container has run.** The machine the tasks were built on has no Docker. The Dockerfiles and `task.toml`
   files follow Harbor's documented format and have not been built, linted by `harbor lint`, or run with Harbor's
   oracle agent. All validity results are from the same grader run without a container.
2. **No judge has run.** No key for a vision model was available. The `art` and `content` rewards are pending
   until one is configured. A first candidate is `qwen/qwen3.8-27b` (it takes images on OpenRouter, checked
   2026-12-13). Before its answers count it has to be measured: on the references, on breaks only a judge can catch
   (a clean drawing of the wrong thing, a map that is a box), and against people.
3. **No agent has run.** There is no baseline, and the difficulty labels come from the size of the reference, not
   from results. A track may turn out saturated or impossible.
4. **The rule grader inherits the validator's holes.** The audit of 2026-11-10 found that `validatePatch` replays
   only the rule that fired, that a one-tick status gate hides an unbounded yield from the economy check, and that
   a status may last without limit. The state comparison bounds this in the stated scenes, and sees nothing of
   what a rule does in other scenes.
5. **A rule is compared in at most three scenes**, all of one host type. A rule written only for those scenes
   passes.
6. **The code tasks' issues were written by a model and not read by people.** Whether an issue says enough to
   pass its hidden tests (which name internal functions and exact test titles) is unchecked. SWE-bench Verified
   needed three annotators per task for this.
7. **There is no private split** (§7).
8. **Not built:** the `open` rule split, the two engine tasks (they have no reference solution), the `thing`
   content split, the `set` and `animation` art splits, rework after feedback, and the human evaluation tooling.
9. **Size.** The task directories take about 60 MB in a working tree (a copy of `world.json` in each content task,
   whole test files in each code task). Git stores identical files once.

## 11. Where the format and the checks come from

- The task format and the oracle and no-op checks: Harbor and Terminal-Bench 2.
- Fail-to-pass and pass-to-pass on a repository's own commits: SWE-bench.
- The validity bar (a solvable task, a null agent that scores nothing, a grader that is tested): the Agentic
  Benchmark Checklist.
- State checks for behaviour and a model only for presentation, with a reference image in front of the judge:
  the findings of SWE-Game, ArtifactsBench and PixelBench summarised in the survey of 2026-12-13.
