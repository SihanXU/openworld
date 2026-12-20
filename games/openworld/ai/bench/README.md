# Run OpenWorld Bench

Start here on a **trusted controller**. The active release has 294 tasks across Rule (61), Code (40), Content (100) and Art (93). The root `bench/` directory serves a different experiment. See the [current leaderboard](https://openworld-fieldbook.sanaka87.chatgpt.site) and [downloadable results](results/current/). The files directly under `results/` describe an older release.

**macOS defaults to `sandbox-exec`. Linux defaults to Docker.** Run `python "$B/run_remote.py" --task rule/body-fireproof` after setup to print the selection without starting a trial. Both backends support all four tracks. Choose the backend on the machine that runs the controller.

| Controller | Backend | Adapters | Requirements beyond the Python setup below |
|---|---|---|---|
| Apple silicon Mac | `--backend sandbox-exec` (default) | `oracle`, `chat`, `codex` | APFS, `/usr/bin/sandbox-exec`, Node and npm in `/opt/homebrew/bin`, ripgrep (`rg`) |
| Linux or Mac | `--backend docker` (Linux default) | `oracle`, `chat` | Docker with Compose v2 and Harbor |

The native backend uses Harbor to parse task packages and runs without a Docker daemon. It uses a private workspace per trial and blocks network access from the candidate terminal. It does not enforce the container CPU, memory or storage quotas. Use Docker for container comparisons and untrusted workloads. Record backend and adapter separately. Missing native prerequisites stop execution without switching to an unrestricted shell.

A coordinator can read this repository. Each evaluated model gets one English instruction and a terminal in its own offline task sandbox. Never point a candidate at this checkout. It includes the solutions, private tests and reference images.

## Give a remote coordinator this request

> Use the [OpenWorld benchmark branch](https://github.com/SihanXU/openworld/tree/feat/benchmark/games/openworld/ai/bench). Follow its benchmark README, pin the checkout SHA and run the offline checks first. Report the selected backend, adapter and any missing dependencies. Use the default for the controller OS unless I requested a specific backend. Use only the model, endpoint, effort, scope and budget I authorized. If any required setting is missing, return the plan before inference. Keep API credentials on the controller. Start with one authorized task, inspect the verifier output, then run only the remaining authorized tasks. Never reroll a submitted answer. Return coverage, per-track scores, token use, cost when known and a private handoff for pending visual reviews. Do not upload jobs.

## 1. Check the release without calling a model

Use macOS or Linux with Python 3.13, Git and a private working directory. If already on the correct branch, start at the SHA check. Run the commands from the repository root.

```bash
git clone --branch feat/benchmark --single-branch https://github.com/SihanXU/openworld.git
cd openworld
git rev-parse HEAD
B=games/openworld/ai/bench
export HARBOR_TELEMETRY=0
RUN=$(mktemp -d)
python3.13 -m venv "$RUN/venv"
. "$RUN/venv/bin/activate"
python -m pip install 'harbor==0.28.0' 'openai==3.72.0'
python "$B/check_release.py"
python "$B/test_remote.py"
python "$B/run_remote.py" --task rule/body-fireproof
```

Expect 294 validated tasks and one selected task. Omit `--task` to list every ID. The default is a plan. No inference or Docker daemon is needed for these checks. Keep the private run directory and recorded SHA for later review. Use a durable private directory for long runs.

## 2. Check the terminal and verifier

On **macOS**, install the native tools with `brew install node ripgrep` if needed. Check `test -x /usr/bin/sandbox-exec` and `which node npm rg`. Use a Node release supported by the pinned packages, such as Node 22.12+ in the 22.x series. On **Linux**, check `docker info` and `docker compose version`. For Docker on a Mac, append `--backend docker` to each runner command. Both backends can need GitHub and npm during setup. Native runs cache the exact game revisions under the private run's `sources/` directory. Keep that directory outside the candidate workspace.

This smoke test uses the host default and no model quota. On macOS it probes the sandboxed terminal, runs the trusted fixture, checks the visible Rule validator inside the sandbox and grades the submission in a fresh workspace.

```bash
python "$B/run_remote.py" --task rule/body-fireproof --adapter oracle --execute --out "$RUN/smoke"
cat "$RUN/smoke/results/rule/body-fireproof/reward.json"
```

The oracle runs the supplied solution for a fixture check. Expect a reward of 1. Keep it separate from every candidate run. Stop if the build or verifier fails.

## 3. Run an authorized candidate

### macOS with a signed-in Codex CLI

Use Codex CLI 0.177.4 with ChatGPT login. Set `OW_MODEL` and `OW_EFFORT` to the authorized values supported by [the CLI transport](judge/code_client.py). No provider API key is needed. The first command plans one task. The second spends login quota. Only run it with authorization.

```bash
python "$B/run_remote.py" --adapter codex --task code/nearby-tree-targeting
python "$B/run_remote.py" --adapter codex --task code/nearby-tree-targeting --execute --out "$RUN/codex"
```

### Chat Completions on either backend

The bundled `chat` adapter uses a trusted HTTPS **Chat Completions** base URL with function tools. Supply `OW_API_KEY` via the host's secret manager, `OW_BASE_URL` including the API base path, and `OW_MODEL` as the provider's exact model ID. Set `OW_EFFORT` only when the endpoint accepts `reasoning_effort`. Never put a key in a command, repository, task image or chat. Set a spending limit at the provider before launch. This adapter does not enforce a currency cap.

```bash
# Inspect the selected task first. The second command consumes model quota.
python "$B/run_remote.py" --adapter chat --task code/nearby-tree-targeting
python "$B/run_remote.py" --adapter chat --task code/nearby-tree-targeting --execute --out "$RUN/candidate"
```

### Scope and resume

Choose **one** scope per new run. For a fresh track replace `--task TRACK/ID` with `--track code`. For a fresh full run use `--all`. To retain the single trial above as part of the full run, use the remaining-task workflow below. Each job uses one attempt and zero retries. The controller stops on infrastructure errors. A timed-out task can still earn credit for the files it saved. Keep the original job and diagnose it before continuing.

When authorized for the full release, extend that same run with the same SHA, backend, adapter, model, effort and endpoint. The runner skips collected tasks and stops on incomplete jobs instead of silently buying another attempt.

```bash
python "$B/run_remote.py" --adapter chat --all --execute --resume --out "$RUN/candidate"
```

For the Codex example, substitute `--adapter codex` and `--out "$RUN/codex"` in the resume command. Keep the same output path for the scoring command below.

Other examples are `rule/body-fireproof`, `content/river-orders` and `art/armor-quiver`. The model can call one Bash tool. Commands start in `/app` on Docker. With `sandbox-exec`, `/app` means the current working directory and the agent uses relative paths. The short protocol permits 24 calls, 60 seconds and 24,000 output characters per call, and 900 seconds total. Art and Content return `out/`, Rule returns `rules/patch/`, `types/` and `statuses/`, and Code returns `packages/` and `games/`. Only the separate verifier gets the tests after submission.

Using a Qwen model through this adapter measures Qwen with the bundled chat loop. For external harnesses such as Claude Code, run the controller outside the sandbox and expose only the task terminal. Keep those harnesses in separate result rows. The standard installed-agent mode may require network access inside the candidate container.

## 4. Score and hand off

Each run contains `run.json`, original `jobs/` and a private `results/TRACK/ID/` tree. Preserve the original files. Use the checker below after each scope.

```bash
python "$B/check_release.py" --results "$RUN/candidate/results"
```

Exit 2 denotes incomplete coverage, including a single-task run. A score of zero counts as measured. Missing verifier data and unresolved visual reviews stay pending. For Code, a missing test report needs diagnosis before assigning a score. The wrapper reports package scores. A separate historical native analysis also reviewed generated test labels.

Art and the ten Content maps require **GPT-6.1 Terra High** after program checks pass. A Linux coordinator can return the private results tree and SHA to the trusted judge host. The checker prints the exact pending commands without spending quota. Run those commands only with separate authorization on the supported judge host, then run the checker again. Keep the same judge for every candidate, including Terra itself. Identify same-model reviews in reports.

[Full scoring, visual rubric and isolation rules](../../../../docs/bench.md) · [Active roster](openworld-bench-shortlist.json)
