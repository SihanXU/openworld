"""Plan or run the active release from a trusted macOS or Docker controller."""

import argparse
import fcntl
import tempfile
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from importlib.metadata import version

from harbor.models.task.task import Task

from check_release import BENCH, ROOT, TRACKS, load_roster, reward


def validate_result(private, task, rubric):
    if task.config.metadata["track"] == "code":
        checks = json.loads((private / "grade.json").read_text())["checks"]
        if not any(c["id"] == "tests-run" and c["ok"] for c in checks):
            raise ValueError(f"No tests reported. Inspect submission and runner in {private}")
    value = reward(private, rubric)
    if value is None and not (rubric and (private / "reward.json").is_file()
                               and (private / "visual.json").is_file()):
        raise ValueError(f"Missing verifier output in {private}")
    return value


def collect(job, task, dest, rubric):
    # A job contains exactly one trial. Never select the best of retries.
    results = list(job.glob("*/result.json"))
    if len(results) != 1:
        raise ValueError(f"Expected one trial in {job}, found {len(results)}")
    trial = json.loads(results[0].read_text())
    error = trial.get("exception_info")
    failed = error and error.get("exception_type") != "AgentTimeoutError"
    if trial.get("task_name") != task.name or failed or not trial.get("verifier_result"):
        raise ValueError(f"Inspect failed trial {results[0]}")
    private = results[0].parent / "verifier"
    publish(private, task, dest, rubric)


def publish(private, task, dest, rubric):
    value = validate_result(private, task, rubric)
    # Keep the original job private. Copy only the files needed for scoring.
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
        stage = Path(tmp) / "result"
        stage.mkdir()
        for name in ("reward.json", "visual.json", "visual-judge.json", "grade.json"):
            src = private / name
            if src.is_file() and not src.is_symlink():
                shutil.copyfile(src, stage / name)
        validate_result(stage, task, rubric)
        stage.rename(dest)
    print(dest.name, "pending Terra High" if value is None else value, flush=True)


def default_backend(platform):
    return "sandbox-exec" if platform == "darwin" else "docker"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    select = parser.add_mutually_exclusive_group()
    select.add_argument("--task", help="TRACK/ID from the active roster")
    select.add_argument("--track", choices=TRACKS)
    select.add_argument("--all", action="store_true")
    parser.add_argument("--backend", choices=["sandbox-exec", "docker"],
                        default=default_backend(sys.platform),
                        help="Default to sandbox-exec on macOS and Docker elsewhere")
    parser.add_argument("--adapter", choices=["oracle", "chat", "codex"], default="oracle")
    parser.add_argument("--out", type=Path, help="New private directory outside this clone")
    parser.add_argument("--resume", action="store_true", help="Skip previously collected trials")
    parser.add_argument("--execute", action="store_true", help="Prepare and execute the selected trials")
    args = parser.parse_args()
    if version("harbor") != "0.28.0":
        parser.error("Install harbor==0.28.0")
    native = args.backend == "sandbox-exec"
    if args.adapter == "codex" and not native:
        parser.error("--adapter codex requires --backend sandbox-exec on macOS")
    if native and sys.platform != "darwin":
        parser.error("sandbox-exec requires macOS. Use --backend docker on Linux.")
    roster = load_roster()
    tasks = {p.relative_to(BENCH / "tasks").as_posix(): (p, Task(p)) for p in roster}
    if args.task and args.task not in tasks:
        parser.error("Unknown TRACK/ID. Run without flags for the full list.")
    selected = {k: v for k, v in tasks.items() if
                (not args.task or k == args.task) and (not args.track or k.startswith(args.track + "/"))}
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip()
    print(f"{revision} | {len(tasks)} validated | {len(selected)} selected | {args.backend} | {args.adapter}")
    if not args.execute:
        print(*selected, sep="\n")
        print("Plan only. No containers or model calls.")
        return
    if not (args.task or args.track or args.all) or not args.out:
        parser.error("--execute requires an explicit scope and --out")
    out = args.out.resolve()
    if out.exists() != args.resume or out.is_relative_to(ROOT):
        parser.error("Use a new private directory outside the clone, or --resume for an existing run")
    if subprocess.check_output(["git", "status", "--porcelain", "--", str(BENCH)], cwd=ROOT):
        parser.error("Use a clean benchmark checkout to record an unambiguous SHA")
    if native:
        from native_runner import trial
        if (not os.access("/usr/bin/sandbox-exec", os.X_OK)
                or not all(shutil.which(cmd) for cmd in ("node", "npm", "rg"))
                or not Path(shutil.which("node")).resolve().is_relative_to("/opt/homebrew/Cellar")
                or not all(os.access("/opt/homebrew/bin/" + cmd, os.X_OK) for cmd in ("node", "npm"))):
            parser.error("Need sandbox-exec, Homebrew Node and npm under /opt/homebrew, and rg. "
                         "Alternatively select --backend docker.")
        if args.adapter == "codex" and not shutil.which("codex"):
            parser.error("Install Codex CLI 0.177.4 for --adapter codex")
    elif not shutil.which("docker") or not shutil.which("harbor"):
        parser.error("Activate the pinned Harbor environment and start Docker")
    env = os.environ.copy()
    env["HARBOR_TELEMETRY"] = "0"
    env["PYTHONPATH"] = str(BENCH)
    agent = "oracle"
    info = dict(revision=revision, backend=args.backend, adapter=args.adapter,
                harbor=version("harbor"), tasks=list(selected))
    if args.adapter == "chat":
        if not all(env.get(k) for k in ("OW_MODEL", "OW_BASE_URL", "OW_API_KEY")):
            parser.error("Set OW_MODEL, OW_BASE_URL and OW_API_KEY on the controller")
        agent = "openworld_agent:OpenWorldAgent"
        from openworld_agent import api_base
        info.update(model=env["OW_MODEL"], effort=env.get("OW_EFFORT"),
                    endpoint_sha256=sha256(api_base().encode()).hexdigest())
    elif args.adapter == "codex":
        if not env.get("OW_MODEL") or not env.get("OW_EFFORT"):
            parser.error("Set OW_MODEL and OW_EFFORT for the signed-in Codex CLI")
        info.update(model=env["OW_MODEL"], effort=env["OW_EFFORT"])
    else:
        for key in list(env):
            if key.startswith("OW_"):
                del env[key]
    os.umask(0o077)
    out.mkdir(parents=True, exist_ok=args.resume)
    lock = (out / ".run.lock").open("a")
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    manifest = out / "run.json"
    if args.resume:
        previous = json.loads(manifest.read_text())
        previous.setdefault("backend", "docker")
        old_tasks = previous.pop("tasks")
        if previous != {k: v for k, v in info.items() if k != "tasks"} or not set(old_tasks) <= set(selected):
            parser.error("Keep the same revision, backend, adapter, model and effort and include the previous scope")
    tmp = out / "run.tmp"
    tmp.write_text(json.dumps(info, indent=2))
    tmp.replace(manifest)
    for key, (path, task) in selected.items():
        name = key.replace("/", "-")
        dest = out / "results" / key
        job = out / "jobs" / name
        if dest.exists():
            if not args.resume or not (dest / "reward.json").is_file():
                raise ValueError(f"Incomplete collection in {dest}")
            validate_result(dest, task, roster[path])
            continue
        if native:
            if not job.exists():
                print(f"Running {key}", flush=True)
                trial(job, path, task, info)
            elif not args.resume or not (job / "verifier/reward.json").is_file():
                raise ValueError(f"Inspect incomplete native job {job} before resuming")
            publish(job / "verifier", task, dest, roster[path])
            continue
        if job.exists():
            if not args.resume:
                raise ValueError(f"Job already exists at {job}")
            collect(job, task, dest, roster[path])
            continue
        print(f"Running {key}", flush=True)
        subprocess.run(["harbor", "run", "-e", "docker", "-n", "1", "-r", "0",
                        "-p", str(path), "-a", agent, "--jobs-dir", str(out / "jobs"),
                        "--job-name", name], cwd=ROOT, env=env, check=True)
        collect(out / "jobs" / name, task, out / "results" / key, roster[path])
    print("Inspect results with", sys.executable, BENCH / "check_release.py",
          "--results", out / "results")


if __name__ == "__main__":
    main()
