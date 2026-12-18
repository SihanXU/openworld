> Historical protocol for [0531895b](https://github.com/SihanXU/openworld/tree/0531895b7b796260655704d1a433813b6f113f3e). Use [the current benchmark](bench.md) for new runs. Run historical commands only at the linked commit.

# The benchmark

A benchmark of agents that extend this world. It has four tracks, one for each kind of thing the project's own
authors make: a rule, a change to the code, a piece of content, a picture. Every task is something the authors
actually made, taken out of the world. The agent is asked to make it again, and the authors' own version is the
reference solution.

The release contains **324 tasks**. The [shortlist](../games/openworld/ai/bench/openworld-bench-shortlist.json)
defines the release by track, ID and repository-relative path. Run `npm run --silent bench -- list` at the
repository root for one path per line. Use these paths when launching an external runner. A recursive scan
of `games/openworld/ai/bench/tasks/` also finds historical packages outside the release.

The CLI and graders live in `games/openworld/ai/src/bench/`. The default `list`, `stats`, `lint` and
`validate` commands share the shortlist. Add `--track` to narrow the selection. Section 2 counts the released
tasks. Section 4 describes candidate generation before selection, and Section 6 reports the checks on the release.

## 1. What is measured, and what is not

One question per track, each about a deliverable that can be checked:

| Track | The agent delivers | The question |
|---|---|---|
| `rule` | a rule in the world's rule language | Can it write the rule that gives a stated outcome, inside the validator's limits? |
| `code` | a change to the engine's or the game's TypeScript | Can it resolve an issue in this codebase without breaking what worked? |
| `content` | a map or crop definition | Can the engine load and traverse the requested place or grow the crop? |
| `art` | an icon, sprite or set | Can it draw the requested subject in the style of the examples? |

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
| rule | `spec`: an authored rule taken out, its outcome stated in words | held out | validator, replay, state comparison | 61 | built |
| rule | `open`: an undefined situation, no outcome given | `rulebench.json` (200), §7.1 (30) | plausibility, by people and a model | 0 | not packaged: no reference solution |
| code | `history`: a commit of this repository | `ai/tasks/history` | hidden tests, fail-to-pass and pass-to-pass | 99 | built |
| code | `engine`: hand-written engine tasks | `ai/tasks/engine` (2) | hidden test | 0 | not converted: no reference solution |
| content | `map`: an authored map taken out | held out | map walk, stated features, layout rules, judge | 66 | built |
| content | `crop`: a crop's types taken out | held out | the crop is farmed by the engine, no judge | 5 | built |
| art | `icon`: an authored 16x16 item icon taken out | held out | program checks, judge | 25 | built |
| art | `sprite`: a fixture or a skill emblem taken out | held out | program checks, judge | 52 | built |
| art | `set`: several pictures that must agree (a crop's stages, a gear set, a walk) | held out | per-picture and cross-picture checks, judge | 16 | built |

The second tag of a rule task is its event kind, the first tag of a content or art task is its
split, and the tags of a code task are its rung, the areas of the repository it touches, and its date.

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

The same grader runs without a container: `validate` (§6) builds the workspace with the function the Dockerfile
calls, and grades with the function `test.sh` calls.

## 4. How the tasks are made

Each track is built by a script from the world as it is, and reports its funnel: how many candidates there were,
and how many were left after each filter. The construction counts below refer to the original candidate pools.
Use a separate scratch directory to generate candidates (§9). The packaged release can be used directly
without the full mining history or a rebuild.

### 4.1 Rule (`build/rule.ts`)

The builder takes an authored rule out of the world and asks, of a situation the rule answered:

1. Is the situation now undefined (does the event reach an undefined leaf, so that a request is raised)?
2. Does the rule change the world there (a status, a number, a thing made, gone or moved), and not only say something?
3. Laid back in as a patch, does the rule itself pass the verifier?

The situations come from two sources.

**The sweep.** The coverage sweep (`tools/src/coverage.ts`) lists every act of the player (use, put, hands, take)
on every pairing of what is held and what it is used on, with the rule that answers it. It reaches the `act` and
`impulse` rules only.

**Play.** The other kinds of event (a status running out, a period of the day, a thing stepping onto another, a
number crossing a threshold) happen only as the world runs. The builder plays the whole game with the explorer of
`tools/src/eval/play.ts` (6 seeds, 12 game hours each), records the scene of every event an authored rule decides
(`buildScenario`), and keeps a scene when its replay in the sandbox is decided by the same rule and gives the same
outcome twice. A scene whose outcome differs under other dice is dropped, and so is a scene that changes in more
than four ways with a rule that only says something (the one real change would be buried).

Removing a `time`, `contact` or `threshold` rule leaves no hole by itself: the world's root rule for that kind
answers with a leaf that does nothing. For such a task the workspace's root rule has that one leaf left open
(`open` in `environment/spec.json`), only when the leaf does nothing but say something and its default changes
nothing in the task's scenes. The instruction names the file. A root leaf that does real work is never opened, so
rules that replace a behaviour (a creature's kit, what a blow does) are not tasks of this form.

| Stage | Left |
|---|---|
| sweep: authored rules that answer a situation specifically | 104 |
| sweep: whose situation is undefined without them | 73 |
| sweep: that change the world there | 48 |
| sweep: that pass the verifier as a patch | 41 |
| sweep: tasks, one per host type whose outcome has a shape of its own, at most 3 per rule | 45 |
| play: events dispatched | 66,911 |
| play: decided by an authored rule (not a root rule, not a generic answer) | 5,758 |
| play: distinct situations (a rule on a host type) | 175 |
| play: not given by a sweep task already | 173 |
| play: undefined without the rule (82 of them with the quiet root leaf left open) | 143 |
| play: whose replay is the play | 141 |
| play: that change the world there | 91 |
| play: whose outcome does not hang on the dice, in a scene that is otherwise calm | 80 |
| play: that pass the verifier as a patch | 58 |
| play: tasks, after one per outcome shape, 3 per rule, and 4 per event family and system | 16 |
| tasks, both sources | 61 |

By event kind: `impulse/handle` 17, `act/use` 15, `impulse/strike` 11, `time/timer` 7, `impulse/coat` 3,
`contact/begin` 2, `impulse/notify` 2, `impulse/offered` 2, `impulse/receive` 1, `threshold/cross` 1, over 16
systems. A rule fails the patch stage when the authors' rule does something a learned rule may not (it sends the
game's own news, harms a person from a world event, or leaves a leaf open with a default of its own). Those are
dropped: a task whose reference cannot pass is not a task. A scene that shows only the marker a restock leaves
(`restocked = 1` on a larder with nothing to restock) is dropped too, because a rule that sets the marker and
restocks nothing would pass it.

Not reached: `bump`, `broken`, `stuck` and `seen` rules (never decided by an authored rule in play, or their
effect is on memory and regard, which the comparison does not read), and most contact hazards and thresholds (the
explorer does not fight long).

The instruction states the outcome exactly. It says in words what the event is, and lists, for up to three scenes,
every change to the world one tick and twenty ticks after the event: who became what, gained or lost which status,
which numbers moved by how much, what appeared, what is gone, and what stands elsewhere. A change that the scene
makes by itself is marked as such and compared all the same. The scenes are in the workspace (`cases/<n>.json`).
What the rule says or shows is the agent's to choose and is not compared.

The verifier (`tracks/rule.ts`) places the rule as the game would, holds it to `validatePatch` (schema, ontology,
host-only writes, the economy, the protected story), checks that the event is now defined, and replays each scene:
the list of changes must equal the reference's.

This split measures writing a rule to a specification. Whether an outcome is the right one for the world is a
different question, with no single answer, and belongs to the `open` split and to people.

### 4.2 Code (`build/code.ts`)

The tasks are commits of this repository that `ai/src/ladder.ts` mined and validated: a commit is kept when its
test changes fail before its code changes and pass after, in three runs of each. The issue was written by a model
(`claude-sonnet-5-5`, low effort) from the commit and its pull request, with a check that it does not quote the
change or name the hidden tests.

| Stage | Left |
|---|---|
| commits on `main` that change both tests and code, under 3,000 lines | 407 |
| validated (the 125 of the first two weeks, and 175 of the 282 later ones, newest first) | 300 |
| fail-to-pass and pass-to-pass stable over 3 runs | 259 |
| with an issue that keeps the change to itself | 258 |
| whose issue names every new exported name its tests use | 248 |
| small enough to read whole: at most 20 fail-to-pass tests and 800 changed lines | 210 |
| kept, in turn from each area of the repository and each rung (tasks) | 120 |

Of the 41 commits that failed validation: 21 were slow (a run of their tests took over five minutes, on a machine
that was loaded at the time), 15 had no test that fails before the change, 3 broke a test that passed before, and 2
had tests that do not run. The other 107 candidates were not validated: the pool was already larger than the track.

Three filters are about quality, not validity. An issue that leaves out a new exported name its tests import
cannot be solved from the issue (10 dropped). A change of thousands of lines or hundreds of tests cannot be read
whole by a person checking the task, and its failures cannot be told apart (38 dropped). The last stage is balance:
a commit counts under the rarest area it touches, and tasks are taken in turn from each area, the rarest first,
and inside an area in turn from each rung, the newest first. Most commits land in the engine and the game's
screens, and without this the editor, the format and the agent would be a handful of tasks.

By area touched (a task may touch several): engine 67, runtime 52, content 42, tools 30, modder 23, format 17,
modules 17, ai 14, agent 13, other 13, editor 8, stdlib 1. By rung (the size and spread of the change): 8 at R1,
36 at R2, 46 at R3, 30 at R4. By date: 29 in the first half of October 2026, 71 in the second, 20 in November.

The environment is the repository at the commit's parent. The reference solution is the commit's change to the code.
The hidden tests are the commit's test files, as whole files: the verifier (`tracks/code-verify.ts`) writes them
over whatever the agent left at those paths, runs them with the repository's own vitest, and requires every
fail-to-pass test to pass and every pass-to-pass test to still pass. The verifier is one file with no imports of
this package, because it runs inside a commit that is older than the benchmark.

### 4.3 Content (`build/content.ts`, `build/content-crop.ts`)

#### The `map` split

The world's hand-made maps come from `buildFord()` (`tools/src/demo/world.ts`, what `npm run gen:world` writes). Each
is reduced to a draft: the rows of terrain characters and each thing on a tile. State, contents, people, heights
and portals are dropped.

| Stage | Left |
|---|---|
| authored maps (hand-made: not the overworld, not the backdrop) | 113 |
| of a usable size (each side 7 to 128 cells, 4 to 512 objects) | 109 |
| that pass every program check themselves | 87 |
| whose layout rules refuse a bare box of their size holding what is asked for | 86 |
| not nearly the same as one already kept, kept in turn across kind and region (tasks) | 66 |

By kind: 37 interiors, 8 dungeons, 8 wild maps, 6 fields, 5 villages, 1 town, 1 temple. 22 of the 66 are larger
than the engine's own map trial accepts (up to 50 by 84 cells and 168 objects). The game stamps small houses from
a few shells, so near-duplicates are dropped, and what is kept is taken in turn across kind and region: the
largest group (interiors of one region) is 20 of 66.

**The walk.** The engine's trial (`trialCreationMap`, `packages/engine/src/creationMaps.ts`) walks a map from its
entry and requires every object to be reached, but refuses a map over 32 cells a side or 64 objects. For larger
maps `tracks/content-layout.ts` repeats the same walk from the engine's public parts (terrain passability, object
blocking, the same entry rule). The build fails if the two ever disagree: on the 68 maps the engine accepts, each
tried whole and cut in two by a wall, they agree 136 times of 136. 18 large outdoor maps fail the entry rule itself
(a bank beyond a bridge, a gate that cannot be reached) and are not tasks.

**What is asked.** The agent is told what the place is (its name, kind, region, where its ways out lead) and what
it must have, in exact terms: a size range, an object cap for a large map, and up to eight minimums derived from
the authors' map. For objects, the five most frequent families (a type id cut to three parts) each with at least
half the authors' count. For terrain, the three widest that cover more than 5% of the map, each with at least a
third of the authors' cells.

**Layout rules.** A walled box with the required objects set down in a row met every minimum. Six measures of a
map's layout were taken over the 109 usable maps of each kind and over the bare box of each map, and a measure
became a rule for a kind where the authors' range tells at least 60% of that kind's boxes apart: the largest share
of objects in one row or column, the largest object-free open square, how many cells of a 3 by 3 grid hold
objects, the number of doorways, the number of open terrains, and the share of objects that touch another. Each
task's rules are stated in its instruction as plain numbers and defined in `MAP.md`. Measures where the authors'
range overlaps the box (wall share, enclosed rooms, objects beside a wall) are not rules.

The workspace holds `MAP.md`, `objects.tsv` (the types that may be placed), `world.json` (the ontology and terrain
table the verifier boots its engine from, so the agent can run the same checks), and two other maps as examples.
The verifier (`tracks/content.ts`) holds no game content: it boots an engine from `world.json` alone. It checks the
file's shape, that every terrain character and object type is known, the size, the walk, the stated minimums, the
layout rules, and that the map is not a copy of an example. A judge then looks at a plan of the map beside the
authors' own (§5.2).

#### The `crop` split

A crop is three types: the plant with its stages, its seed, and what it bears. The task takes them out and asks for
them back as data (`out/crop.json`). The workspace holds the world without them (every other type and all the
world's rules), two other crops as examples, and a brief: how many waterings and game hours to ripeness, what a
harvest gives, whether the plant bears again, what eating the produce restores, and the range the world's crops
keep between a crop's value and the time it takes.

| Stage | Left |
|---|---|
| crops of the world | 22 |
| that bear a food, so a program can check the use of what is harvested | 16 |
| that nothing else names, in the world's data or in the code the agent is given | 11 |
| whose own types pass every check | 11 |
| of a habit and pace no crop already kept has (tasks) | 5 |

The verifier (`tracks/content-crop.ts`) does not compare with the reference. It lays the types into the world and
farms the crop with the engine and the world's own rules: the seed is sown on farmland, the plant waits unwatered,
ripens after the stated waterings and hours, a sickle gives the stated harvest, the plant is gone or bears again,
the produce is eaten, and the values are in range. There is no judge. Recipes, monsters with their kits and quests
were considered and left out: none can be graded by the engine without content rules that are themselves the
answer.

### 4.4 Art (`build/art.ts`)

Every picture is one the authors drew or generated for the game, taken out. The program checks of each kind of
picture are calibrated on the authors' own pictures of that kind: the bounds contain every one of them.

| Stage | Left |
|---|---|
| `icon`: 16x16 item icons the catalogue names | 53 |
| that a type of the world uses | 50 |
| that pass the program checks themselves (tasks) | 50 |
| `sprite`: pictures the game names that are not item icons (63 fixture frames, 541 skill emblems) | 604 |
| that a type uses, or whose generator says what the emblem shows | 423 |
| that are hard-edged pixel art on a clear ground | 405 |
| kept (every fixture, and 60 skill emblems in turn from each branch of the skill tree) | 105 |
| that pass the program checks themselves (tasks) | 105 |
| `set`: sets of pictures the game names (15 crops, 32 gear sets, 9 walk sheets) | 56 |
| with at least 2 other sets to show that hold no drawing of its own | 49 |
| that pass every program check themselves | 49 |
| that bring a silhouette no earlier set has (tasks) | 31 |

**`icon`.** The agent is told what the thing is (its name, its place in the type tree, its tags) and is shown six
icons of the set, the nearest by type.

**`sprite`.** Fixtures of one tile (20 tasks), tall fixtures (14), wide fixtures (11) and 64x64 skill emblems
(60). The brief is what the repository says the picture shows: the type's name and tags, the comment of the
generator that drew it, the skill's own text. 181 skill emblems with no such note are not tasks.

**`set`.** The three growth stages of a crop (13 tasks), the pieces of a gear set (12), and the sixteen frames of
a creature's walk (6). The agent is shown two or three other complete sets. Beyond the per-picture checks, the
pictures are held to each other, with thresholds from the authors' own sets: a shared palette (the share of each
picture's pixels whose colour is drawn in another picture of the set), the overlap of consecutive pictures, the
change of drawn area from one picture to the next, and no two pictures the same. Every number is in the task's
`RULES.md`. The authors recolour drawings across sets (the ice golem is the stone golem in blue, an armour set is
its slot templates in four colours), so a set whose every silhouette an earlier task already has is not a task
(18 dropped), and a set is never shown a set that shares a drawing with it.

The verifier (`tracks/art.ts`) checks each picture by program: the file reads, its size, every pixel clear or
opaque (crops, which are soft-edged, are read at an alpha threshold), the number of drawn pixels, the number of
colours, the share of the drawing in its largest connected part, and that it is not a copy of a picture it was
shown. For an icon: 24 to 224 pixels drawn, 2 to 12 colours, at least 85% in one part. When all of these hold, a
vision-language model answers a checklist with the authors' picture beside the submission (§5.2).

Left out: large illustrated pictures (buildings, bosses, faces, the interface), where pixel rules mean little,
and animations with fewer than four examples to calibrate on.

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

`npm run bench -- lint` checks each selected package. The package's tests
(`games/openworld/ai/test/bench.test.ts`) build tasks from the current world and run the same three checks, so a
change to the world that breaks a task fails CI.

The release reports in `games/openworld/ai/bench/reports/validity-<track>.json` cover only the selected IDs.
We ran native validation for Rule, Content and Art and filtered the original Code validation record by ID.
The older `funnel-*.json` files describe historical builds and do not determine membership.

| Track | Tasks | Reference passes | Nothing fails | Breaks caught |
|---|---|---|---|---|
| rule | 61 | 61 | 61 | 244 of 244 |
| content | 71 | 71 (maps: program checks, judge pending) | 71 | 730 of 730 |
| art | 93 | 93 (program checks, judge pending) | 93 | 892 of 892 |
| code | 99 | 99 | 99 | 99 of 99 |

The checks have found bad tasks, which is what they are for:

- Two icons (feed and fertilizer) are recolours of each other, so each was shown as a style example for the other:
  the answer was in the workspace, and the reference was refused as a copy. The builder now never shows a picture
  that is 75% or more the same as the one asked for.
- The commits mined on a Mac carried the path of the machine in the names of their tests, so every reference was
  refused. `ladder.ts` `statuses()` now names a test by its path in the repository when the workspace is reached
  through a link.
- A walled box with the required objects in a row passed every program check of a map task. The `bare-box` break
  now fails the layout rules on all 66 map tasks, and is the only failing program check on each.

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
npm run --silent bench -- list             # paths of the 324 released packages
npm run bench -- lint                      # format checks for the selected packages
npm run bench -- validate --track art      # reference passes, nothing fails, breaks are caught
npm run bench -- stats                     # tasks by track, source, difficulty, system
npm run bench -- workspace --track rule --env <task>/environment --out <dir>
npm run bench -- grade --track rule --tests <task>/tests --work <dir> --out <dir>
```

For a candidate build, run `npm run bench -- build --track rule --root <scratch>` with a fresh output
directory. The builder writes its report there. Passing `--root <scratch>` to the inspection commands
scans that separate build. The packaged tasks and release membership stay unchanged.

`gradeSubmission` in `harness.ts` grades what an agent left in a directory the way the verifier does: a fresh
workspace, with only the task's artifacts copied in.

## 10. Not done yet

What a reader should not assume from the numbers above:

1. **No container has run.** The machine the tasks were built on has no Docker. The Dockerfiles and `task.toml`
   files follow Harbor's documented format and have not been built, linted by `harbor lint`, or run with Harbor's
   oracle agent. All validity results are from the same grader run without a container.
2. **No judge has run.** No key for a vision model was available. The `art` rewards and the `content` map rewards are pending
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
6. **The code tasks' issues were written by a model and not read by people.** A program checks that an issue names
   every new exported name its tests use (§4.2). Whether it says enough about behaviour to pass hidden tests that
   assert exact values is unchecked. SWE-bench Verified needed three annotators per task for this.
7. **There is no private split** (§7).
8. **Not built:** the `open` rule split, the two engine tasks (they have no reference solution), content tasks for
   recipes, monsters and quests (no sound program check was found, §4.3), animations other than walks, rework
   after feedback, and the human evaluation tooling.
9. **Size.** The task directories take about 100 MB in a working tree (a copy of `world.json` in each content task,
   whole test files in each code task). Git stores identical files once.
10. **The layout rules close one hole, not all.** The same box with its objects on an even lattice still passes
    every program check on 10 of the 66 map tasks (6 of the 8 wild maps). The thresholds were chosen after seeing
    the data, on 9 to 11 maps for some kinds: in a leave-one-out run, 14 of the 109 authored maps break a rule
    calibrated without them. A good map outside the authors' range is refused, which the instruction at least says.
11. **Weak program checks in art.** Where the authors' own range is wide, the bounds are loose: a skill emblem
    needs 20% of its pixels in one part, a crop's ripe stage needs 37% of its colours shared, a walk's frames need
    differ by one pixel. Three unrelated green plants of growing size pass the crop checks. Gear sets come from
    slot templates, so those tasks are close to each other. The judge decides all of this.
12. **Thin rule tasks.** 10 of the 16 play-sourced rule tasks have one scene. Twelve run in a world whose root rule
    has one leaf opened for the task (§4.1). The comparison does not read how long a status lasts, people's memory
    and regard, story facts, or the cell a dropped thing lands on.
13. **The crop split follows a pattern.** The world still holds crops of the same habit and pace as the one taken
    out, so the work is finding which properties drive the behaviour and meeting the stated numbers. There are 5.
14. **Code tasks dropped as slow** were timed on a loaded machine and not retried, and 107 candidate commits were
    never validated. The track is a selection of the history, not a census of it.

## 11. Where the format and the checks come from

- The task format and the oracle and no-op checks: Harbor and Terminal-Bench 2.
- Fail-to-pass and pass-to-pass on a repository's own commits: SWE-bench.
- The validity bar (a solvable task, a null agent that scores nothing, a grader that is tested): the Agentic
  Benchmark Checklist.
- State checks for behaviour and a model only for presentation, with a reference image in front of the judge:
  the findings of SWE-Game, ArtifactsBench and PixelBench summarised in the survey of 2026-12-13.
