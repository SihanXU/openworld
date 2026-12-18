"""Optional macOS-only single-use Codex CLI transport, pinned to the tested CLI."""
import base64
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from terra import MODEL, EFFORT, GUARD, schema, require, validate

DISABLE = ('hooks', 'plugins', 'apps', 'memories', 'shell_tool', 'unified_exec',
           'multi_agent', 'multi_agent_v2', 'image_generation', 'shell_snapshot')
SANDBOX = '/usr/bin/sandbox-exec'


def profile(binary, root, local):
    # No ordinary home directory, other jobs, repository, or execution of shell commands.
    network = '(deny network-outbound) (allow network-outbound (remote ip "localhost:*"))' if local else ''
    return f"""(version 1)
(allow default)
(deny file-read* file-write* process-exec)
(allow file-read-metadata)
(allow file-read* (subpath "/System") (subpath "/usr") (subpath "/bin")
  (subpath "/private/etc") (subpath "/dev") (literal {json.dumps(binary)}) (literal "/"))
(allow file-read* file-write* (subpath {json.dumps(str(root))}) (literal "/dev/null"))
(allow process-exec (literal {json.dumps(binary)}))
{network}"""


def run(packet, *, mock_port=None):
    validate(packet)
    result, _ = generate(MODEL, '\n\n'.join([packet['system'], GUARD, packet['prompt']]),
                         schema(packet['ids']), packet['images'], mock_port=mock_port, effort=EFFORT)
    return result, None


def generate(model, prompt, output_schema, images=(), *, mock_port=None, check_login=False, effort=EFFORT):
    require(effort in ("low","medium","high") or (effort=="xhigh" and model=="gpt-6-luna"))
    require(model in ('gpt-6.1-sol', 'gpt-6.1-terra', 'gpt-6-luna'))
    require(sys.platform == 'darwin' and Path(SANDBOX).is_file())
    binary = str(Path(shutil.which('codex')).resolve(strict=True))
    local = mock_port is not None
    with tempfile.TemporaryDirectory(prefix='owl-') as temp:
        root = Path(temp).resolve()
        home, work, cache = root / 'home', root / 'work', root / 'cache'
        for folder in (home, work, cache):
            folder.mkdir(mode=0o700)
        env = dict(HOME=str(home), CODEX_HOME=str(home), TMPDIR=str(cache),
                   PATH='/usr/bin:/bin', LANG='en_US.UTF-8')
        policy = profile(binary, root, local)
        if not local:
            # Use the system CA bundle inside the restricted filesystem.
            env.update(SSL_CERT_FILE='/etc/ssl/cert.pem', CODEX_CA_CERTIFICATE='/etc/ssl/cert.pem')
            proxy = os.environ.get('PILOT_LOOPBACK_PROXY')
            if proxy:
                require(re.fullmatch(r'http://127[.]0[.]0[.]1:[0-9]{1,5}', proxy))
                env.update(HTTPS_PROXY=proxy, https_proxy=proxy, HTTP_PROXY=proxy, http_proxy=proxy,
                           ALL_PROXY=proxy, all_proxy=proxy)
            # Let the trusted client use the signed-in account. Do not read or duplicate credentials.
            auth = Path.home() / '.codex' / 'auth.json'
            require(auth.is_file() and not auth.is_symlink())
            (home / 'auth.json').symlink_to(auth)
            policy += f'\n(allow file-read-data (literal {json.dumps(str(auth))}))'
        prefix = [SANDBOX, '-p', policy, binary]
        version = subprocess.check_output(prefix + ['--version'], cwd=work, env=env,
                                          text=True, timeout=10, stderr=subprocess.DEVNULL)
        require(version.strip() == 'codex-cli 0.177.4')
        if not local:
            status = subprocess.run(prefix + ['login','status'], cwd=work, env=env,
                                    text=True, capture_output=True, timeout=15)
            require(status.returncode == 0 and 'Logged in using ChatGPT' in status.stdout + status.stderr)
            if check_login:
                return 'ChatGPT', {}
        args = ['exec', '--ephemeral', '--skip-git-repo-check', '--ignore-user-config',
                '--sandbox', 'read-only', '--json', '-m', model,
                '-c', 'web_search="disabled"', '-c', 'approval_policy="never"',
                '-c', f'model_reasoning_effort="{effort}"', '--output-schema', 'schema.json']
        for feature in DISABLE:
            args += ['--disable', feature]
        if local:
            env.update(NO_PROXY="127.0.0.1,localhost", no_proxy="127.0.0.1,localhost")
            args += ["--disable", "respect_system_proxy"]
            require(type(mock_port) is int and 1 <= mock_port <= 65535)
            args += ['-c', 'model_provider="fixture"', '-c',
                     'model_providers.fixture={name="fixture",'
                     f'base_url="http://127.0.0.1:{mock_port}/v1",wire_api="responses",'
                     'requires_openai_auth=false,stream_max_retries=0,request_max_retries=0}']
        else:
            args += ['--enable', 'respect_system_proxy', '-c','forced_login_method="chatgpt"']
        (work / 'schema.json').write_text(json.dumps(output_schema))
        for index, encoded in enumerate(images, 1):
            name = f'image-{index}.png'
            (work / name).write_bytes(base64.b64decode(encoded, validate=True))
            args += ['--image', name]
        try:
            proc = subprocess.run(prefix + args + ['-'], input=prompt, text=True, cwd=work,
                                  env=env, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                  timeout=480, check=False)
        except subprocess.TimeoutExpired:
            raise RuntimeError('CLI timed out before receiving a complete answer') from None
        if proc.returncode:
            # Keep account and session data out of reports.
            errors = [json.loads(l) for l in proc.stdout.splitlines() if l.startswith('{')]
            msgs = ' '.join(json.dumps(e) for e in errors if e.get('type') in ('error','turn.failed'))
            categories = ('workspace routing discovery failed', 'usage limit', 'error sending request',
                          'failed to connect', 'invalid schema', 'auth token', 'failed to load',
                          'permission denied', 'unexpected status', 'not supported', 'not available',
                          'rate limit', 'unauthorized', 'connection', 'timed out', 'stream disconnected')
            msg = next((s for s in categories if s in msgs.lower()), 'CLI failed')
            raise RuntimeError(f'{msg} (exit {proc.returncode})')
        events = [json.loads(line) for line in proc.stdout.splitlines() if line.strip()]
        if not events or events[-1]['type'] != 'turn.completed':
            raise RuntimeError('Missing turn completion')
        messages = []
        for event in events:
            if event['type'].startswith('item.'):
                item = event['item']
                # A reconnect notification can precede the sole final answer in a completed turn.
                if item['type']=='error' and re.match(r'^reconnecting\b',item.get('message',''),re.I):
                    continue
                if item['type'] not in ('agent_message', 'reasoning'):
                    kind = item['type'] if re.fullmatch('[a-z_]{1,40}',item['type']) else 'unknown'
                    raise RuntimeError(f'Unexpected CLI item in tool-free session: {kind}')
                if event['type'] == 'item.completed' and item['type'] == 'agent_message':
                    messages.append(item['text'])
        # CLI may emit a progress message before the final structured answer.
        # Do not select among multiple candidate answers.
        if not messages:
            raise RuntimeError('Missing final answer')
        for earlier in messages[:-1]:
            try:
                parsed = json.loads(earlier)
            except json.JSONDecodeError:
                continue
            if isinstance(parsed, dict) and set(parsed) == set(output_schema['properties']):
                raise RuntimeError('Multiple structured answers')
        return messages[-1], events[-1].get('usage', {})
