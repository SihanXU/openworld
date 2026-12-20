"""macOS execution for the active task packages. No Docker daemon required."""

import asyncio
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from types import SimpleNamespace

from check_release import ROOT
import code_terminal as terminal

UPSTREAM = "https://github.com/SihanXU/openworld.git"
CLI = "games/openworld/ai/src/bench/cli.ts"


def run(argv, cwd, **env):
    subprocess.run(argv, cwd=cwd, check=True, timeout=300,
                   env=dict(PATH="/opt/homebrew/bin:/usr/bin:/bin", CI="1", **env))


def source(cache, pin):
    """Build once per exact game revision. Never use the current tree as a fallback."""
    if not re.fullmatch("[a-f0-9]{40}", pin):
        raise ValueError("Expected a full game SHA")
    game = cache / pin
    if game.is_dir():
        return game
    cache.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=cache) as tmp:
        tree = Path(tmp) / "game"
        tree.mkdir()
        archive = Path(tmp) / "source.tar"
        command = ["git", "archive", "-o", archive, pin]
        if subprocess.run(command, cwd=ROOT, stderr=subprocess.DEVNULL).returncode:
            # Single-branch and shallow clones may lack a task's historical revision.
            repo = cache / "history.git"
            if not repo.exists():
                subprocess.run(["git", "init", "--bare", repo], check=True)
            subprocess.run(["git", "fetch", "--depth=1", "--no-tags", UPSTREAM, pin],
                           cwd=repo, check=True, timeout=600)
            subprocess.run(command, cwd=repo, check=True)
        subprocess.run(["tar", "-xf", archive, "-C", tree], check=True)
        run(["npm", "ci", "--ignore-scripts", "--no-audit", "--no-fund"], tree,
            HOME=str(cache), npm_config_prefer_offline="true")
        tree.rename(game)
    return game


class Terminal:
    path_note = "\nOn macOS /app means the current working directory. Use relative paths.\n"

    def __init__(self, app):
        self.app = app

    async def exec(self, command, cwd, timeout_sec):
        if cwd != "/app" or timeout_sec != 60:
            raise ValueError("Unexpected terminal settings")
        output = await asyncio.to_thread(terminal.shell, self.app, command)
        status, _, body = output.partition("\n")
        return SimpleNamespace(return_code=int(status.removeprefix("exit ")), stdout=body, stderr="")


def trial(job, path, task, info):
    meta = task.config.metadata
    track = meta["track"]
    game = source(job.parent.parent / "sources", meta["commit"])
    node = [terminal.NODE, "--import", "tsx"]

    def starter(parent, app):
        workspace = path / "environment/workspace"
        if track == "code":
            terminal.starter(parent, app)
        elif track == "rule":
            run([*node, CLI, "workspace", "--track", track, "--env", path / "environment",
                 "--out", app], parent)
            # Package only the visible validator. Its generated launcher otherwise
            # points outside the sandbox. The bundled CLI never spawns tsx itself.
            validator = app / "validate.mjs"
            run(["node_modules/.bin/esbuild", "packages/ai/src/service/validate-cli.ts",
                 "--bundle", "--platform=node", "--format=esm", "--log-level=error",
                 f"--outfile={validator}"], parent)
            validator.write_text(validator.read_text().replace(
                'createRequire(import.meta.url).resolve("tsx/cli")', '""'))
        elif workspace.is_dir():
            shutil.copytree(workspace, app)
        else:
            app.mkdir()

    job.mkdir(parents=True)
    app = job / "sandbox/app"
    if info["adapter"] == "codex":
        terminal.submit(job, path, game, info["model"], info["effort"], starter)
    else:
        app.parent.mkdir()
        starter(game, app)
        terminal.prepare_shell(app)
        if info["adapter"] == "oracle":
            probe = terminal.shell(app, 'node --version && rg --version')
            if not probe.startswith("exit 0\n"):
                raise RuntimeError(f"Native terminal unavailable: {probe[:250]}")
            # Only the trusted fixture has access to the supplied solution.
            run(["/bin/bash", path / "solution/solve.sh"], app,
                SOLUTION_DIR=str(path / "solution"), APP_DIR=str(app))
            if track == "rule":
                check = terminal.shell(app, "node validate.mjs")
                if not check.startswith("exit 0\n"):
                    raise RuntimeError(f"Rule validator failed: {check[:250]}")
        elif info["adapter"] == "chat":
            from harbor.models.agent.context import AgentContext
            from openworld_agent import OpenWorldAgent
            context = AgentContext()
            agent = OpenWorldAgent(logs_dir=job)
            asyncio.run(agent.run((path / "instruction.md").read_text(), Terminal(app), context))
            terminal.save(job / "context.json", context.model_dump(mode="json"))
        else:
            raise ValueError("Unknown adapter")

    logs = job / "verifier"
    logs.mkdir()
    if track == "code":
        terminal.grade(job, path, game)
        result = terminal.read(job / "result.json")
        terminal.save(logs / "grade.json", dict(**result, checks=[
            dict(id="tests-run", ok=result["reported"] > 0)]))
        terminal.save(logs / "reward.json", dict(reward=result["reward"]))
        return

    tests = path / "tests"
    work = job / "ver/app"
    work.parent.mkdir()
    starter(game, work)
    terminal.transfer(app, work, path)
    if (tests / "capture.mjs").is_file():
        run([*node, tests / "capture.mjs", track, tests, work, logs], game)
    elif track == "rule" and path.name in {"farm-harvest--berry-ripe", "farm-pick--berry-ripe"}:
        # These portable package verifiers check inherited crop yield at both
        # ticks. The historical CLI alone only checks explicit property writes.
        run(["/bin/bash", tests / "test.sh"], game, BENCH_ROOT=str(game),
            TESTS_DIR=str(tests), APP_DIR=str(work), LOG_DIR=str(logs))
    elif (tests / "card.json").is_file():
        with tempfile.NamedTemporaryFile(dir=game, suffix=".ts") as script:
            shutil.copyfile(tests / "verify.ts", script.name)
            run([*node, script.name, tests / "card.json", work / "out/build.json", logs], game)
    else:
        run([*node, CLI, "grade", "--track", track, "--tests", tests, "--work", work,
             "--out", logs], game)
