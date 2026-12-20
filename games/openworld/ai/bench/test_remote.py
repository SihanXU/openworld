"""Offline controller checks. No network, Docker or model account required."""

import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace as Obj
from unittest.mock import AsyncMock, patch

from harbor.models.agent.context import AgentContext
from harbor.models.task.task import Task
from openai.types.chat.chat_completion_message_function_tool_call import (
    ChatCompletionMessageFunctionToolCall,
)

from openworld_agent import play
from run_remote import BENCH, collect, default_backend, validate_result


def reply(n):
    call = ChatCompletionMessageFunctionToolCall(
        id="call", type="function", function={"name": "bash", "arguments": '{"command":"pwd"}'}
    )
    return Obj(choices=[Obj(message=Obj(tool_calls=[call] * n, content=None))],
               usage=Obj(prompt_tokens=12, completion_tokens=2,
                         prompt_tokens_details=Obj(cached_tokens=5)))


class TestRemote(unittest.IsolatedAsyncioTestCase):
    def test_defaults(self):
        self.assertEqual(default_backend("darwin"), "sandbox-exec")
        self.assertEqual(default_backend("linux"), "docker")

    @unittest.skipUnless(sys.platform == "darwin" and shutil.which("rg") and
                         Path("/usr/bin/sandbox-exec").exists(), "macOS native terminal")
    async def test_native_terminal(self):
        from native_runner import Terminal, terminal
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            app = root / "sandbox/app"
            app.mkdir(parents=True)
            (root / "private").write_text("private marker")
            terminal.prepare_shell(app)
            env = Terminal(app)
            async def bash(command):
                return await env.exec(command, "/app", 60)
            self.assertEqual((await bash("echo hello > visible")).return_code, 0)
            self.assertEqual((await bash("cat visible")).stdout, "hello\n")
            denied = await bash("cat ../../private")
            self.assertNotEqual(denied.return_code, 0)
            self.assertNotIn("private marker", denied.stdout)
            self.assertNotEqual((await bash("echo bad > ../../private")).return_code, 0)
            self.assertEqual((root / "private").read_text(), "private marker")
            model = AsyncMock()
            model.chat.completions.create.side_effect = [reply(1), reply(0)]
            await play(model, "fixture", None, "Test", env, AgentContext())
            request = model.chat.completions.create.call_args.kwargs
            self.assertIn(str(app), request["messages"][2]["content"])

    async def test_limits(self):
        model = AsyncMock()
        model.chat.completions.create.side_effect = [reply(1), reply(24)]
        env, ctx = AsyncMock(), AgentContext()
        env.exec.return_value = Obj(return_code=0, stdout="x" * 30000, stderr="")
        await play(model, "fixture", "medium", "Test", env, ctx)
        self.assertEqual(ctx.metadata["calls"], 24)
        self.assertEqual(env.exec.await_count, 24)
        env.exec.assert_called_with(command="pwd", cwd="/app", timeout_sec=60)
        self.assertEqual((ctx.n_input_tokens, ctx.n_cache_tokens, ctx.n_output_tokens), (24, 10, 4))
        request = model.chat.completions.create.call_args.kwargs
        self.assertEqual(request["reasoning_effort"], "medium")
        self.assertEqual(len(request["messages"][2]["content"]), 24000)

    async def test_docker_timeout(self):
        model, env, ctx = AsyncMock(), AsyncMock(), AgentContext()
        model.chat.completions.create.side_effect = [reply(1), reply(0)]
        env.exec.side_effect = RuntimeError("Command timed out after 60 seconds")
        await play(model, "fixture", None, "Test", env, ctx)
        self.assertEqual(ctx.metadata["calls"], 1)
        model.chat.completions.create.side_effect = [reply(1)]
        env.exec.side_effect = RuntimeError("Docker unavailable")
        with self.assertRaises(RuntimeError):
            await play(model, "fixture", None, "Test", env, AgentContext())

    def test_native_berry_verifier(self):
        from native_runner import trial
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            for name in ("farm-harvest--berry-ripe", "farm-pick--berry-ripe"):
                path = BENCH / "tasks/rule" / name
                job = root / "jobs" / name
                game = root / "game"
                with patch("native_runner.source", return_value=game), \
                     patch("native_runner.terminal.submit"), patch("native_runner.terminal.transfer"), \
                     patch("native_runner.run") as run:
                    def stub(argv, cwd, **env):
                        if "workspace" in argv:
                            work = Path(argv[-1])
                            work.mkdir(exist_ok=True)
                            (work / "validate.mjs").touch()
                    run.side_effect = stub
                    trial(job, path, Task(path), dict(adapter="codex", model="mock", effort="medium"))
                    run.assert_called_with(["/bin/bash", path / "tests/test.sh"], game,
                                           BENCH_ROOT=str(game), TESTS_DIR=str(path / "tests"),
                                           APP_DIR=str(job / "ver/app"), LOG_DIR=str(job / "verifier"))

    def test_missing_packet(self):
        with tempfile.TemporaryDirectory() as tmp:
            task = Task(BENCH / "tasks/art/armor-quiver")
            (Path(tmp) / "reward.json").write_text('{"program_pass":1}')
            with self.assertRaises(ValueError):
                validate_result(Path(tmp), task, ["identity"])

    def test_collection(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            trial = root / "job" / "trial"
            private = trial / "verifier"
            private.mkdir(parents=True)
            task = Task(BENCH / "tasks/rule/body-fireproof")
            result = dict(task_name=task.name, verifier_result=dict(rewards=dict(reward=1)),
                          exception_info=dict(exception_type="AgentTimeoutError"))
            (trial / "result.json").write_text(json.dumps(result))
            (private / "reward.json").write_text('{"reward":1}')
            (private / "diagnostics").write_text("keep private")
            collect(root / "job", task, root / "out", [])
            self.assertEqual([x.name for x in (root / "out").iterdir()], ["reward.json"])
            (root / "job/second").mkdir()
            (root / "job/second/result.json").write_text(json.dumps(result))
            with self.assertRaises(ValueError):
                collect(root / "job", task, root / "duplicate", [])


if __name__ == "__main__":
    unittest.main()
