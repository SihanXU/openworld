"""Offline checks. No credentials, paid requests or production endpoints."""
import base64
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import subprocess
import sys
import threading
from unittest.mock import patch
import terra


def answer(packet, count):
    return json.dumps({'answers': [{'id': key, 'pass': i < count, 'why': 'mock'}
                                  for i, key in enumerate(packet['ids'])]})


def check(packet):
    n = len(packet['ids'])
    for count in (n-1, n):
        result = terra.evaluate(packet, lambda p: (answer(p, count), terra.MODEL))
        assert result['strict'] == int(count == n) and result['reward'] == result['judge'] == count/n
    valid = answer(packet, n)
    bad = [valid.replace(packet['ids'][0], packet['ids'][1]), 'not JSON',
           '{"answers":[]}', valid.replace('true', '1'), valid.replace('mock','')]
    for raw in bad:
        result = terra.evaluate(packet, lambda p: (raw, terra.MODEL))
        assert result['status'] == 'pending' and 'reward' not in result
    replies = iter(['not JSON', valid])
    recovered = terra.evaluate(packet, lambda p: (next(replies), terra.MODEL), 1)
    assert recovered['attempts'] == 2 and recovered['reward'] == 1


class Fixture(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_POST(self):
        raw = self.rfile.read(int(self.headers['Content-Length']))
        if self.headers.get('Content-Encoding') == 'zstd':
            raw = subprocess.check_output(['zstd','-dc'], input=raw)
        self.server.requests.append((self.path, json.loads(raw), self.headers.get('Authorization')))
        self.send_response(200)
        self.send_header('Content-Type','text/event-stream')
        self.end_headers()
        events = [
            dict(type='response.created', response=dict(id='resp_1')),
            dict(type='response.output_item.done',
                 item=dict(id='msg_1',type='message',role='assistant',
                           content=[dict(type='output_text',text=self.server.answer)])),
            dict(type='response.completed',response=dict(id='resp_1',status='completed',output=[]))]
        for event in events:
            self.wfile.write(('event: '+event['type']+'\ndata: '+json.dumps(event)+'\n\n').encode())


def check_cli(packet):
    from isolated_codex import run
    with HTTPServer(('127.0.0.1', 0), Fixture) as server:
        server.requests = []
        server.answer = answer(packet, len(packet['ids']))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with patch.dict(os.environ, {'BENCH_JUDGE_KEY':'never-share-this-sentinel',
                                         'CODEX_HOME':'/never-share-this-sentinel'}):
                raw, _ = run(packet, mock_port=server.server_port)
                assert terra.verdict(raw,packet['ids']) == json.loads(server.answer)['answers']
        finally:
            server.shutdown()
            thread.join()
        assert len(server.requests) == 1
        target, body, auth = server.requests[0]
        assert target == '/v1/responses' and not auth
        assert body['model'] == terra.MODEL and not body.get('tools') and not body.get('store')
        assert body['reasoning']['effort'] == terra.EFFORT == 'high'
        assert not body.get('previous_response_id') and body['text']['format']['type'] == 'json_schema'
        encoded = json.dumps(body)
        for forbidden in ('never-share-this-sentinel', str(Path.home()), str(Path.cwd()), 'OpenWorld-Atlas'):
            assert forbidden not in encoded
        parts = [part for msg in body['input'] if msg.get('role') == 'user' for part in msg['content']]
        images = [part for part in parts if part.get('type') == 'input_image']
        assert len(images) == len(packet['images'])
        assert any(packet['prompt'] in part.get('text','') for part in parts)
        print('CLI mock', body['model'], body['reasoning']['effort'], len(images), 'images, zero tools')


if __name__ == '__main__':
    root = Path(sys.argv[1])
    packets = {}
    failures = 0
    for path in sorted(root.glob('*/verifier/visual.json')):
        p = terra.parse(path.read_bytes())
        if p['status'] == 'program_failed':
            assert terra.evaluate(p, lambda _: sys.exit(3))['reward'] == 0
            failures += 1
        else:
            check(p)
            packets[path.parent.parent.name] = p
    assert len(packets) in (103, 159) and failures == 2
    print(f'Validated {len(packets)} visual packets and two hard failures')
    if '--cli' in sys.argv:
        for name in ['armor-quiver','set-walk-stone-golem','abbey']:
            check_cli(packets[name])
