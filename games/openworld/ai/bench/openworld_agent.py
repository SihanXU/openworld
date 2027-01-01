"""Harbor 0.28 host agent for tool-capable Chat Completions endpoints."""

import asyncio
import json
import os
from time import monotonic
from urllib.parse import urlsplit

from harbor.agents.base import BaseAgent
from openai import AsyncOpenAI

BASH = {
    "type": "function",
    "function": {
        "name": "bash",
        "description": "Run one Bash command in /app. Files persist across calls.",
        "parameters": {
            "type": "object",
            "properties": {"command": {"type": "string"}},
            "required": ["command"],
            "additionalProperties": False,
        },
    },
}
RULES = """
You have one offline Bash tool. Each call starts in /app. You may inspect
files, edit them and run visible tests. Use up to 24 calls, 60 seconds
and 24,000 output characters per call. The total time limit is 900 seconds.
Stay inside the task. Do not use other agents, external services or hidden
checks. Save the requested files. A short final reply ends your attempt.
"""


async def play(client, model, effort, instruction, environment, context):
    messages = [{"role": "user", "content": instruction + "\n" + RULES}]
    totals = dict(n_input_tokens=0, n_output_tokens=0, n_cache_tokens=0)
    calls = 0
    started = monotonic()
    extra = {"reasoning_effort": effort} if effort else {}
    context.metadata = dict(model=model, effort=effort, adapter="openworld-chat-v1")
    try:
        async with asyncio.timeout(900):
            while calls < 24:
                reply = await client.chat.completions.create(
                    model=model, messages=messages, tools=[BASH], **extra
                )
                usage = reply.usage
                for key, value in [
                    ("n_input_tokens", getattr(usage, "prompt_tokens", None)),
                    ("n_output_tokens", getattr(usage, "completion_tokens", None)),
                    ("n_cache_tokens", getattr(getattr(usage, "prompt_tokens_details", None),
                                               "cached_tokens", None)),
                ]:
                    totals[key] = None if totals[key] is None or value is None else totals[key] + value
                msg = reply.choices[0].message
                if not msg.tool_calls:
                    return
                messages.append(dict(role="assistant", content=msg.content,
                                     tool_calls=[c.model_dump(exclude_none=True) for c in msg.tool_calls]))
                for call in msg.tool_calls:
                    calls += 1
                    try:
                        cmd = json.loads(call.function.arguments)["command"]
                        if call.function.name != "bash" or not isinstance(cmd, str):
                            raise ValueError()
                    except (ValueError, TypeError, KeyError):
                        text = "Expected bash with one string command."
                    else:
                        try:
                            result = await environment.exec(command=cmd, cwd="/app", timeout_sec=60)
                            text = f"exit {result.return_code}\n{result.stdout or ''}{result.stderr or ''}"
                        except RuntimeError as error:
                            if str(error) != "Command timed out after 60 seconds":
                                raise
                            text = "Command timed out."
                        except TimeoutError:
                            text = "Command timed out."
                    messages.append(dict(role="tool", tool_call_id=call.id, content=text[:24000]))
                    if calls == 24:
                        return
    except TimeoutError:
        if monotonic() - started < 899:
            raise
        context.metadata["timeout"] = True
    finally:
        context.metadata.update(calls=calls, elapsed_sec=round(monotonic() - started, 2))
        for key, value in totals.items():
            setattr(context, key, value)


def api_base():
    endpoint = os.environ["OW_BASE_URL"].rstrip("/")
    url = urlsplit(endpoint)
    if url.scheme != "https" or not url.hostname or url.username or url.password or url.query or url.fragment:
        raise ValueError("Use a trusted HTTPS API base without credentials or query parameters")
    return endpoint


class OpenWorldAgent(BaseAgent):
    @staticmethod
    def name():
        return "openworld-chat"

    def version(self):
        return "1.0"

    async def setup(self, environment):
        pass

    async def run(self, instruction, environment, context):
        instruction += getattr(environment, "path_note", "")
        endpoint = api_base()
        async with AsyncOpenAI(base_url=endpoint, api_key=os.environ["OW_API_KEY"],
                               max_retries=0) as client:
            await play(client, os.environ["OW_MODEL"], os.getenv("OW_EFFORT"),
                       instruction, environment, context)
