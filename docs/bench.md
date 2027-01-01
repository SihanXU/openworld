# OpenWorld Bench · 294 tasks

[Start a remote evaluation](../games/openworld/ai/bench/README.md) with the same command on either host. The controller selects **sandbox-exec on macOS** and **Docker on Linux**. The plan prints the backend before execution. Use `--backend docker` on a Mac for Harbor container trials.

Use the [active shortlist](../games/openworld/ai/bench/openworld-bench-shortlist.json) for every new run. The original [324-task release](bench-324.md) at `0531895b` used different instructions, different task selection and binary visual grading. Report its results separately.

**Visual judge: GPT-6.1 Terra (`gpt-6.1-terra`), High effort.** Use this judge for every candidate, including DeepSeek. Only the 93 Art tasks and 10 Content maps require it, and only after program checks pass. The other 191 tasks use program checks alone.

The shortlist declares `visual_judge`. Each visual task declares `metadata.visual_judge_model` and `metadata.visual_judge_effort` in `task.toml`. The verifier writes `visual-judge.json` beside each pending `visual.json`. Keep these files on the verifier side. A worker without access to Terra can return the private verifier directory for review on a separate host.

## 1. Get the tasks

Check out `feat/benchmark`, record its full SHA and pin the same commit for every candidate. Install the repository dependencies with the project's supported Node version. Use Python 3.11 or newer for the release checker. Run these commands from the root.

```sh
git rev-parse HEAD
npm ci --ignore-scripts --no-audit --no-fund
npm run --silent bench -- list
npm run --silent bench -- stats
npm run --silent bench -- lint
python3 games/openworld/ai/bench/check_release.py
```

The [tasks directory](../games/openworld/ai/bench/tasks) contains 61 Rule, 40 Code, 100 Content and 93 Art packages. Each Content family has ten tasks. The families cover enchantment, elemental casting, crafting, alchemy, fantasy items, monsters, skills, NPC requests, crops and maps. The sibling archive keeps unselected packages. Never pool it with the release. The 40 Code tasks retain their original IDs in `metadata.upstream_id`.

Each listed path is a standalone Harbor package. Give the runner the path and give the candidate only the English `instruction.md` and that task's starter environment. Never mount the checkout in the candidate container. This is a public repository, so runtime isolation cannot exclude prior exposure.

### Self-contained instructions

Use the English instruction once. It already includes the relevant writing or drawing rules. Art and Content starter directories omit duplicate Markdown guides. Give the model the same terminal access as before. There is no required search or self-test.

- Rule uses the game's no-tool `briefOf` selection with the held-out rule removed. The instruction includes the event, current roles and properties, missing branch, up to four related rules, a short patch guide and the required replay outcomes. Large examples omit their trees. The benchmark still collects rule files and grades one submission. It does not run the live game's repair loop.
- Art includes the file format, pixel limits, set constraints and review criteria. Candidates can inspect `style/` for visual examples.
- Content includes the design constraints, tables and file format. Maps and crops keep their examples and data files available for lookup. Code still uses the historical game checkout.

To verify the embedded Rule context against the game, run `node --import tsx games/openworld/ai/bench/rule_brief.mjs` from the repository root. Pass `--write` to refresh just those context sections. Keep the game inputs aligned with the task pin when regenerating.

Report the exact revision used. The [archived results](../games/openworld/ai/bench/results/README.md) predate this instruction change. Do not attribute those scores to the new prompts.

## 2. Terminal protocol

Use the same agent adapter and tool description for each model. The controller authenticates the model outside the task sandbox. For each task, start a fresh conversation, an empty history and a workspace at the task's pinned game revision. Keep the environment offline during the trial. Image construction may require GitHub and npm access.

- Offer one Bash tool on all tracks. Start every command in the writable `/app` workspace. On macOS this denotes the current task directory. Use relative paths there. Files persist between calls. The agent may read, search, write scripts, edit files, and run visible checks and tests. It may not read hidden materials, access a network, call other agents or use a second model.
- The short terminal comparison permits 24 Bash calls, 60 seconds per call, 24,000 characters of output per call and 900 seconds for the entire attempt, subject to any smaller task limits. Count calls even when they fail. One call can execute a script. Record model ID, effort, adapter, call count, time, input and output tokens and any cost estimate. Report missing usage as unknown. Keep different budgets and adapters in separate tables.
- Collect the final disk state once when the agent finishes or exhausts the budget. Do not grade the final message as a patch. No verifier feedback or revisions are allowed. Keep a valid submission even if the agent reaches the limit. Record infrastructure failures separately. Never choose among several valid runs.
- Each task declares 2 CPUs, 4 GiB memory and 10 GiB storage. Harbor builds the task Dockerfile for container trials. The macOS backend uses separate native workspaces, with no container resource quotas. Report the backend and adapter with each score and keep their results separate.

| Track | Starter material | Paths collected from /app |
|---|---|---|
| Rule | Incident, rule format, cases, ontology, existing data and validator | `rules/patch`, `types`, `statuses` |
| Code | Historical source tree, visible tests and installed dependencies at the task's parent revision | `packages`, `games` |
| Content | Maps and crops include examples and game data. The 70 design tasks start with an output directory. NPC tasks start empty. | `out` |
| Art | Style samples in `style/` and an output directory | `out` |

The host copies only the declared artifacts into a fresh verifier environment. Extra files outside those roots do not invalidate collected code. Only the verifier gets `tests/` after submission. Only the reference agent gets `solution/`. Keep the verifier logs private. The reference images and evaluation credentials must never enter the agent environment.

## 3. Run and check

For each listed task, run the terminal adapter against the package using Harbor or a runner implementing the same isolation and artifact contract. Harbor runs `tests/test.sh` in the separate verifier. The macOS runner calls the pinned grading code in a fresh workspace after copying only the declared outputs. For Code it uses the package's hidden tests, Vitest and original test labels. For visual packages, finish the host-side step below before aggregating. The generic native `bench grade` command and historical provider flags do not implement the deferred Terra step. The native `bench validate` command checks trusted fixtures for development. It is not the model evaluation command.

Keep each task's output in a private directory named by track and ID. An example is `$RUN/art/armor-quiver/` containing the verifier files and, after review, `terra.json`. Use a fresh run root for every model and effort. After grading, run:

```sh
python3 games/openworld/ai/bench/check_release.py --results "$RUN"
```

Before aggregation, inspect Code tasks with no reported tests in `grade.json`. The verifier emits zero for both a broken submission and an interrupted runner. Keep submission errors at zero. If the runner failed, withhold the reward and verify the same submitted files on a healthy runner.

The checker prints the required judge, per-track coverage and scores. For each packet missing a review it prints a host command. The checker never calls a model. Only run the printed commands with authorization to spend account quota, then repeat the check. If an existing review has status `pending`, investigate the failed request before retrying. Keep valid scores. When switching judge effort, preserve the previous results separately. For unchanged tasks and submissions, copy the original verifier files into a fresh run directory and review the saved visual packets with High. Do not relabel old verdicts or mix efforts. Missing or pending results prevent a complete score. For repeated runs, publish all attempts and the sampling protocol.

## 4. What earns points

Scores range from 0 to 1. Program checks run first. A failed required check gives zero, even when the artwork looks good. A broken verifier or a missing judge result leaves the score pending.

| Track | Tasks | What the verifier checks | Final score |
|---|---:|---|---|
| Rule | 61 | Rule validation and required event outcomes | All pass = 1, otherwise 0 |
| Code | 40 | At least one required new check, every required new check passes and all required regression checks still pass | All pass = 1, otherwise 0 |
| Content, non-map | 90 | Submitted game data and required scenarios, including farming and crafting | All pass = 1, otherwise 0 |
| Content, maps | 10 | Map format, layout constraints and traversal, followed by visual review | 0 on program failure, otherwise passed items / 4 |
| Art, icons and sprites | 77 | Required dimensions, palette and other task checks, followed by visual review | 0 on program failure, otherwise passed items / 4 |
| Art, sets | 16 | Frame checks and set consistency, followed by visual review | 0 on program failure, otherwise passed items / 5 |

## Who grades the images

Use **GPT-6.1 Terra, High** for every candidate model. Each submission gets a fresh, isolated session with tools disabled. The host supplies the short visual brief, numbered images and the task's checklist. It withholds the candidate model name, conversation, terminal transcript, source files and previous scores.

- For an icon, sprite or set, Terra sees the rendered submission, style examples and one accepted reference. A quiver icon has four questions covering recognition, style, silhouette and craft. A walking set has five covering recognition, identity across frames, motion, style and craft.
- For a map, Terra sees two top-down plans, the submission and the reference. It checks the requested place, layout, object placement and finish.

Terra returns one yes or no and a short visible reason for each item. The host counts the answers. Three passes on a four-item icon give **0.75**. Four passes on a five-item set give **0.80**. An invalid 17×16 submission for a required 16×16 canvas gets **0** before review. Missing, duplicate or malformed answers leave the task pending. Never sample multiple valid reviews and take the best one.

### Read the right output

For all 103 visual tasks, the deferred verifier writes a private `visual.json`. Its accompanying `reward.json` contains diagnostic flags only. A program pass alone does not earn full credit. Run the following on the trusted host, outside the task container.

```sh
python3 games/openworld/ai/bench/judge/terra.py "$VERIFIER_DIR/visual.json"
```

This validates the packet offline. Only for an authorized, metered run, use the following command with the signed-in ChatGPT account. The supplied transport requires macOS, sandbox-exec and Codex CLI 0.177.4.

```sh
python3 games/openworld/ai/bench/judge/terra.py "$VERIFIER_DIR/visual.json" --live --out "$VERIFIER_DIR/terra.json"
```

Read `terra.json.reward` for a scored or program-failed task. A pending task has no reward. The `strict` field is diagnostic. For the 191 program-only tasks use the verifier reward directly. Store all grading packets privately.

## Report results

The [results directory](../games/openworld/ai/bench/results) contains the bilingual offline Fieldbook, the nine-model terminal comparison, the Terra High Art reviews and per-task CSVs. It also documents the native adapter and the distinction between raw and reviewed Code scores. Keep these files outside all candidate environments.

Report each track as 100 times the mean of its task rewards, with measured and expected counts. For a complete run the Fieldbook also displays 100 times the sum of the 294 rewards divided by 294. Content includes the ten maps. Do not average the four track means. Mark partial coverage and keep pending tasks out of the denominator. Never treat a partial mean as a complete run.
