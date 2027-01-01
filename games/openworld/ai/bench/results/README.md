# OpenWorld Bench results

[Current leaderboard](https://openworld-fieldbook.sanaka87.chatgpt.site) · [Current scores](current/scores.csv) · [Task scores](current/tasks.csv) · [Offline HTML](current/index.html) · [Verifier revision](https://github.com/SihanXU/openworld/tree/46fac6cda283467a1befad20fd40319d10a4a84e/games/openworld/ai/bench)

The current report contains full 294-task records for all 29 configurations (16 GPT runs on Codex CLI, 6 rescored Claude runs and 2 full Qwen runs on Claude Code, 4 Gemini runs on Antigravity CLI, and 1 DeepSeek V4.1 Flash run on Custom Bash). The revised tests cover three Code tasks and two Rule tasks. GPT-6.1 Terra High reviewed eligible submissions for all 93 Art tasks and 10 Content maps, including the eight Art tasks and five maps regraded with additional task context. Unaffected scores carry forward. For Qwen, both runs requested Medium effort; Bailian mapped Qwen 4 Max Medium to High, while Qwen 3.8 Max's effective effort tier is unconfirmed. `Gemini 4 Neon`, `Gemini Helium`, `Gemini 4 Hydrogen`, and `Gemini 4 Carbon` (Medium, Antigravity CLI) each cover all 294 active tasks with single-attempt offline workspaces and GPT-6.1 Terra High visual review. Run `python results/current/check.py` from the benchmark directory to check the tables and prompts.

## DeepSeek V4.1 Flash (High)

The Custom Bash run scored **70.48/100** on all 294 tasks. It used DeepSeek's Chat Completions API (`deepseek-flash`, build 1214, high reasoning) and one submission per task at `dfeb8818`. The runner followed the benchmark chat adapter's prompt and Bash interface. It used separate offline Linux Docker containers for solving and verification, each with 2 vCPUs and 4 GiB of memory. Each task allowed 900 seconds and 24 Bash calls, with 60 seconds and 24,000 returned characters per call and 32,768 output tokens per completion. The 18 tasks affected by the verifier update were regraded from saved submissions at `24fc8f5e`.

Of 103 visual tasks, 34 failed the program checks and scored zero. GPT-6.1 Terra High reviewed the other 63 Art submissions and 6 maps in separate ephemeral, read-only sessions. The Windows transport used Codex CLI 0.177.4 with process limits and the repository's prompt, images and schema. An offline request check found an empty top-level tools list, while `additional_tools` still named the functions and collaboration namespaces. The runner rejected tool events and recorded none in the 69 completed reviews.

## Archived results

[Evaluation protocol](../../../../../docs/bench.md) · [Task snapshot](https://github.com/SihanXU/openworld/tree/5d1c71e43f22aefa36b567613447ec4d11a2e43c/games/openworld/ai/bench/tasks)

The Fieldbook and scores preserve the linked task snapshot. The active Rule, Art and Content instructions have since changed.

Download either HTML file and open it locally. Each works offline. The [bilingual Fieldbook](OpenWorld-Fieldbook.html) covers 294 tasks. The [Code and Art report](OpenWorld-Code-Art-High.html) lets you inspect each score, the terminal comparison, submitted artwork and individual visual decisions. Both reports are for readers. Keep the entire results directory outside every candidate workspace.

## Sol and Luna

Scores range from 0 to 100. The [scoreboard](OpenWorld-Scoreboard.csv) includes per-track means and coverage. Each measured task has the same weight. Rule and Content retain their previous results, including the ten Content maps. Luna completed 30, 86, 86 and 100 Content tasks respectively. Only the 294-task rows cover the full benchmark.

| Model | Effort | Code / 40 tasks | Art / 93 tasks | Measured | Mean |
|---|---|---:|---:|---:|---:|
| GPT-6.2 Sol | Low | 92.50 | 71.40 | 294 | 85.68 |
| GPT-6.2 Sol | Medium | 95.00 | 59.62 | 294 | 83.91 |
| GPT-6.2 Sol | High | 95.00 | 62.69 | 294 | 84.63 |
| GPT-6 Luna | Low | 35.00 | 15.22* | 224 | 31.32 |
| GPT-6 Luna | Medium | 52.50 | 16.51 | 280 | 33.34 |
| GPT-6 Luna | High | 60.00 | 24.73 | 280 | 51.70 |
| GPT-6 Luna | XHigh | 65.00 | 37.20 | 294 | 62.70 |

\* Luna Low retains its earlier Art score because the original submissions were unavailable.

## Code with terminal access

The [seven effort settings](OpenWorld-Code-Efforts.csv) and [nine models at Medium](OpenWorld-Code-40-Medium.csv) share the 80 Sol and Luna Medium submissions. Join on model, effort and task to obtain 560 distinct submissions. Each candidate could search and edit the historical checkout, run visible tests and submit once. The short terminal protocol allowed 24 Bash calls, 60 seconds per call and 900 seconds per attempt. The host collected only the declared directories. These runs used native macOS sandboxes and a fresh Vitest workspace for grading. Docker and Harbor were not used.

| Medium | Passed / 40 | Reviewed score |
|---|---:|---:|
| GPT-6.3 Astra | 39 | 97.50 |
| GPT-6.2 Sol | 38 | 95.00 |
| GPT-6.1 Sol | 38 | 95.00 |
| GPT-6.2 Astra | 37 | 92.50 |
| GPT-6.1 Terra | 37 | 92.50 |
| GPT-6 Astra | 37 | 92.50 |
| GPT-6 Sol | 36 | 90.00 |
| GPT-5.6 Luna | 23 | 57.50 |
| GPT-6 Luna | 21 | 52.50 |

The tables use `reviewed_points`. The CSVs retain the exact-name grade in `points`. On `necromancer-advancement`, Vitest builds some test names from a skill ID and its translated display name. The [review](../judge/code_review.py) matches that suite by file, suite and unique skill ID when the full test sets match. It preserves every assertion and changes nine of the 560 grades. The pinned task verifier remains unchanged. Thirteen submissions failed during parsing or initialization and scored zero on replay. One GPT-5.6 Luna turn on `rule-based-remedies` used its final disk state and has no token receipt. Empty usage fields mean unknown.

## Art reviewed by GPT-6.1 Terra High

The [Art table](OpenWorld-Art-Terra-High.csv) contains six groups of 93 existing submissions and nine separate single-task pilot submissions. The pilot uses the same quiver prompt for each model. It contributes nothing to the six means. No artwork was regenerated. Program checks rejected 247 submissions. Terra High assessed the remaining 320 against the same checklists, using the submission, style examples and an accepted reference. Each passing item earns one fourth of an icon or sprite score, or one fifth of a set score. The report embeds only the submitted image for each review. The judge packets stay private.

## Reproduce the checks

Run from the repository root with Python 3.11 or newer. The following commands use no model quota.

```sh
B=games/openworld/ai/bench
python3 "$B/check_release.py"
python3 "$B/results/check.py"
```

The second command checks the offline pages, task inputs and samples, prompt hashes, overlapping rows, Code test counts, visual decisions and scoreboard arithmetic. It does not regenerate model answers.

### Native Code adapter

The [single-task adapter](../judge/code_terminal.py) uses macOS, Homebrew Node, ripgrep and an APFS scratch directory. Use a trusted clean clone with the pinned historical commits available. Run this empty-submission check before a live run. The installation step needs network access. Keep the resulting scratch directory private.

```sh
B=games/openworld/ai/bench
TASK=slime-king-single-split
PIN=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["commit"])' "$B/tasks/code/$TASK/meta.json")
WORK=$(mktemp -d)
mkdir -p "$WORK/parents/$PIN"
git archive "$PIN" | tar -x -C "$WORK/parents/$PIN"
(cd "$WORK/parents/$PIN" && npm ci --ignore-scripts --no-audit --no-fund)
python3 "$B/judge/code_terminal.py" "$TASK" --parents "$WORK/parents" --out "$WORK/baseline"
```

For an authorized live trial, use a fresh output directory and add `--live --model gpt-6.2-sol --effort medium`. The tested client requires Codex CLI 0.177.4 signed into ChatGPT and consumes account quota. Only the host client uses the login. Keep the controller, logs, reports and verifier outside the agent sandbox. Inspect `result.json` for the raw grade and `review.json` for the review. Investigate any missing test report before accepting a score. Use the [separate Terra workflow](../../../../../docs/bench.md) for visual tasks.
