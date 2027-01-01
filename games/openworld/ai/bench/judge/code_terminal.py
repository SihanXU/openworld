"""Replay one native Code task on macOS. No model request without --live."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time

import code_client
from code_review import audit

BENCH = Path(__file__).resolve().parents[1]
TASKS = BENCH / "tasks/code"
NODE = os.path.realpath(shutil.which("node")) if shutil.which("node") else None
SCHEMA = dict(
    type="object",
    properties={"note": {"type": "string"}},
    additionalProperties=False,
    required=["note"],
)


def prompt_for(t):
    return (
        (t / "instruction.md").read_text()
        + """

This is an offline terminal task. Your separate task sandbox is writable. You are authorized to edit files there through the provided terminal even though the client and host are isolated. Use the terminal MCP bash tool to read and write actual files in your workspace. In functions.exec call:
text(await tools.mcp__terminal__bash({command:"pwd; ls -a"}))
Only this tool can access the task. Paths shown as /app in the request mean the current working directory, use relative paths. Every bash call starts there and files persist. You may run visible checks, write scripts or inspect files. Node, python3 and rg are available. No network, external tools, other agents or hidden checks. Do not access anything outside the task. You have up to 24 bash commands, each up to 60 seconds. Submit once by returning the final JSON with a short completion note. The grader reads files from disk only, after you finish.
"""
    )


def save(f, d):
    p = f.with_suffix(".tmp")
    p.write_text(json.dumps(d, ensure_ascii=False))
    p.replace(f)


def read(f):
    return json.loads(f.read_text())


def prepare_shell(app):
    # Install the tool once, before the first candidate command can change the directory.
    data = app.parent / "local"
    data.mkdir()
    shutil.copy2(shutil.which("rg"), data / "rg")


def shell(app, cmd):
    box = app.parent
    data = box / "local"
    policy = f"""(version 1)
(deny default)
(allow file-read-metadata process-fork sysctl-read mach-lookup ipc-posix*)
(allow signal (target self))
(allow file-read* (subpath "/usr") (subpath "/System") (subpath "/bin") (subpath "/private/etc") (subpath "/dev") (subpath "/opt/homebrew/Cellar") (subpath "/opt/homebrew/bin") (subpath "/opt/homebrew/opt") (subpath {json.dumps(str(box))}) (literal "/"))
(allow file-write* (subpath {json.dumps(str(box))}) (literal "/dev/null"))
(allow process-exec (subpath "/usr/bin") (subpath "/bin") (subpath "/opt/homebrew/Cellar") (subpath {json.dumps(str(box))}))
(deny network*)"""
    env = dict(
        OPENSSL_CONF="/dev/null",
        HOME=str(data),
        TMPDIR=str(data),
        PATH=str(data) + ":/opt/homebrew/bin:/usr/bin:/bin",
        LANG="en_US.UTF-8",
        CI="1",
        APP=str(app),
        PYTHONDONTWRITEBYTECODE="1",
    )
    with tempfile.TemporaryFile() as f:
        p = subprocess.Popen(
            [
                "/usr/bin/sandbox-exec",
                "-p",
                policy,
                "/bin/bash",
                "--noprofile",
                "--norc",
                "-c",
                "ulimit -t 50; ulimit -f 131072; " + cmd,
            ],
            stdout=f,
            stderr=subprocess.STDOUT,
            stdin=subprocess.DEVNULL,
            cwd=app,
            env=env,
            start_new_session=True,
        )
        try:
            p.wait(timeout=60)
        except subprocess.TimeoutExpired:
            pass
        finally:
            try:
                os.killpg(p.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            p.wait()
        f.seek(0)
        out = f.read(24001).decode(errors="replace")
    return (
        "exit "
        + str(p.returncode)
        + "\n"
        + out[:24000]
        + ("\n[truncated]" if len(out) > 24000 else "")
    )


def broker(app, channel, stop, log):
    n = 0
    while not stop.wait(0.025):
        for f in channel.glob("*.req"):
            cmd = f.read_text()
            n += 1
            try:
                out = (
                    shell(app, cmd)
                    if n <= 24
                    else "No more calls available. Finish now."
                )
            except Exception as ex:
                out = str(type(ex))
            with log.open("a") as h:
                h.write(
                    json.dumps(dict(n=n, status=out.splitlines()[0], length=len(out)))
                    + "\n"
                )
            f.with_suffix(".ans").write_text(f"{n}/24 commands used. " + out)
            f.with_suffix(".ans").replace(f.with_suffix(".res"))
            f.unlink()


def verify(work, task, tmp):
    # Only the trusted controller reads the test manifest. The runner has no access to logs or the original task.
    tests = task / "tests"
    card = json.loads((tests / "code.json").read_text())
    for n in card["tests"]:
        src = tests / "files" / n
        if src.is_file():
            (work / n).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(src, work / n)
    for n in card["deleted"]:
        (work / n).unlink(missing_ok=True)
    paths = [n for n in card["tests"] if (work / n).is_file()]
    cache = tmp / "cache"
    cache.mkdir()
    for sub in (".vite", ".vite-temp", ".cache"):
        (work / "node_modules" / sub).mkdir(exist_ok=True)
    q = lambda path: json.dumps(str(path))
    policy = f"""(version 1)
(deny default)
(allow file-read-metadata process-fork sysctl-read mach-lookup ipc-posix*) (allow signal (target self))
(allow file-read* (subpath "/usr") (subpath "/System") (subpath "/bin") (subpath "/private/etc")
 (subpath "/dev") (subpath "/opt/homebrew") (subpath {q(work)}) (subpath {q(cache)}) (literal "/"))
(allow file-write* (subpath {q(cache)}) (subpath {q(work/'node_modules/.vite')})
 (subpath {q(work/'node_modules/.vite-temp')}) (subpath {q(work/'node_modules/.cache')}) (literal "/dev/null"))
(allow process-exec (literal {q(NODE)}) (subpath {q(work/'node_modules/@esbuild')}))"""
    proc = subprocess.run(
        [
            "/usr/bin/sandbox-exec",
            "-p",
            policy,
            NODE,
            "node_modules/vitest/vitest.mjs",
            "run",
            *paths,
            "--pool=threads",
            "--maxWorkers=2",
            "--reporter=json",
            f"--outputFile={cache}/results.json",
        ],
        cwd=work,
        timeout=920,
        env=dict(
            PATH="/usr/bin:/bin:" + str(Path(NODE).parent),
            HOME=str(cache),
            TMPDIR=str(cache),
            CI="1",
            NO_COLOR="1",
        ),
        capture_output=True,
    )
    try:
        report = json.loads((cache / "results.json").read_text())
    except (OSError, ValueError):
        raise RuntimeError(
            "No Vitest JSON " + proc.stderr[-190:].decode(errors="replace")
        )
    status = {}
    errors = []
    for group in report["testResults"]:
        if not group.get("assertionResults") and group.get("message"):
            errors.append(group["message"][:240])
    if errors:
        print(
            "suite error",
            task.name,
            re.sub(r"/[^ ]+", "[path]", errors[0])[:90],
            flush=True,
        )
    for group in report["testResults"]:
        path = Path(group["name"]).relative_to(work)
        for a in group["assertionResults"]:
            status[f"{path}::{a['fullName']}"] = a["status"]
    counts = {
        k: sum(status.get(n) == "passed" for n in card[k])
        for k in ("FAIL_TO_PASS", "PASS_TO_PASS")
    }
    totals = {k: len(card[k]) for k in counts}
    return dict(
        status="tested" if status else "no_tests",
        reward=int(bool(status) and counts == totals and totals["FAIL_TO_PASS"] > 0),
        counts=counts,
        totals=totals,
        reported=len(status),
    )


def starter(parent, app):
    subprocess.run(["cp", "-cR", parent, app], check=True)
    for path in [
        ".git",
        ".claude",
        "bench",
        "games/openworld/ai/bench",
        "games/openworld/ai/tasks",
        "games/openworld/tools/tasks",
        "packages/tools/tasks",
    ]:
        p = app / path
        if p.is_symlink() or p.is_file():
            p.unlink()
        elif p.exists():
            shutil.rmtree(p)


def submit(d, t, parent, model, effort, initialize=starter):
    a = d / "sandbox" / "app"
    a.parent.mkdir()
    chan = d / "channel"
    chan.mkdir()
    initialize(parent, a)
    prepare_shell(a)
    stop = threading.Event()
    th = threading.Thread(
        target=broker, args=(a, chan, stop, d / "access.jsonl"), daemon=True
    )
    th.start()
    prompt = prompt_for(t)
    save(
        d / "start.json",
        dict(
            model=model,
            effort=effort,
            task=t.name,
            time=time.time(),
            prompt=hashlib.sha256(prompt.encode()).hexdigest(),
        ),
    )
    try:
        res, usage = code_client.generate(
            model, prompt, SCHEMA, source=chan, log=d, effort=effort
        )
        save(d / "answer.json", dict(res=res, usage=usage, time=time.time()))
    except Exception as e:
        if (d / "events.json").exists():
            ev = read(d / "events.json")
            if ev[-1]["event"] == "turn.completed" and (d / "access.jsonl").exists():
                save(d / "recovery.json", dict(reason=str(e)[:140], time=time.time()))
                print("Using final disk state after a completed turn")
                return
        if "timed out" in str(e) and (d / "access.jsonl").exists():
            save(
                d / "recovery.json",
                dict(reason="timeout, use final disk", time=time.time()),
            )
            return
        raise
    finally:
        stop.set()
        th.join()
    print("Output tokens:", usage.get("output_tokens"))


def transfer(a, w, t):
    for sub in read(t / "meta.json")["artifacts"]:
        rel = sub.removeprefix("/app/")
        p = a / rel
        if p.resolve() != p:
            raise ValueError("Unexpected artifact link")
        if not p.is_dir():
            if (w / rel).exists():
                shutil.rmtree(w / rel)
            continue
        for f in p.rglob("*"):
            if (
                f.is_symlink()
                or not (f.is_dir() or f.is_file())
                or f.stat().st_size > 16000000
            ):
                raise ValueError("unsafe artifact")
        dest = w / rel
        if dest.exists():
            shutil.rmtree(dest)
        dest.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["cp", "-cR", p, dest], check=True)


def grade(d, t, parent):
    a = d / "sandbox/app"
    ver = d / "ver"
    w = ver / "app"
    ver.mkdir()
    starter(parent, w)
    transfer(a, w, t)
    result = verify(w, t, ver)
    save(d / "result.json", result)
    counts, changed = audit(d, read(t / "tests/code.json"), t.name)
    reviewed = int(
        tuple(result["totals"][key] for key in ("FAIL_TO_PASS", "PASS_TO_PASS"))
        == counts
        and counts[0] > 0
    )
    save(
        d / "review.json",
        dict(reward=reviewed, counts=counts, label_mismatches=changed),
    )
    print(result["status"], "raw", result["reward"], "reviewed", reviewed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "task",
        choices=sorted(t.name for t in TASKS.glob("*/") if (t / "task.toml").is_file()),
    )
    parser.add_argument(
        "--parents",
        type=Path,
        required=True,
        help="Directory of clean, dependency-installed git archives by revision",
    )
    parser.add_argument(
        "--out",
        type=Path,
        required=True,
        help="Fresh private trial directory outside the checkout",
    )
    parser.add_argument("--model")
    parser.add_argument("--effort", choices=["low", "medium", "high", "xhigh"])
    parser.add_argument(
        "--live",
        action="store_true",
        help="Use the signed-in ChatGPT account for one turn",
    )
    args = parser.parse_args()
    if sys.platform != "darwin" or not NODE or not shutil.which("rg"):
        parser.error("Requires macOS, Node and ripgrep")
    t = TASKS / args.task
    parent = args.parents.resolve() / read(t / "meta.json")["commit"]
    d = args.out.resolve()
    if (
        not (parent / "node_modules/vitest/vitest.mjs").is_file()
        or (parent / ".git").exists()
    ):
        parser.error(
            "Use a clean archive of the pinned parent with dependencies installed"
        )
    if d.is_relative_to(BENCH.parents[3]) or d.is_relative_to(parent):
        parser.error("Use a private output directory outside both source trees")
    if args.live and not (args.model and args.effort):
        parser.error("Specify --model and --effort")
    os.umask(0o077)
    d.mkdir(mode=0o700)
    if args.live:
        submit(d, t, parent, args.model, args.effort)
    else:
        a = d / "sandbox/app"
        a.parent.mkdir()
        starter(parent, a)
        prepare_shell(a)
        print("Offline baseline, no changes submitted")
        print(shell(a, "pwd; node --version"))
    grade(d, t, parent)


if __name__ == "__main__":
    main()
