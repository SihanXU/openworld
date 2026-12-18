"""Check the active Harbor release and aggregate one model run. No inference."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import sys
import shlex
import tomllib

BENCH = Path(__file__).resolve().parent
ROOT = BENCH.parents[3]
TRACKS = {'rule': 61, 'code': 40, 'content': 100, 'art': 93}
ARTIFACTS = {
    'code': ['/app/packages', '/app/games'],
    'rule': ['/app/rules/patch', '/app/types', '/app/statuses'],
    'art': ['/app/out'], 'content': ['/app/out'],
}
sys.path.insert(0, str(BENCH / 'judge'))
import terra  # noqa: E402

VISUAL_JUDGE = dict(model=terra.MODEL, effort=terra.EFFORT)


def check(ok, path):
    if not ok:
        raise ValueError(f'Unexpected release or result format: {path}')


def load_roster():
    manifest = BENCH / 'openworld-bench-shortlist.json'
    config = terra.parse(manifest.read_bytes())
    check(config['visual_judge'] == VISUAL_JUDGE, manifest)
    included = config['included']
    roster = {}
    check(set(included) == {k.title() for k in TRACKS}, manifest)
    for track, count in TRACKS.items():
        rows = included[track.title()]
        check(len(rows) == count, manifest)
        for entry in rows:
            slug = entry['id']
            path = BENCH / 'tasks' / track / slug
            check(path.name == slug and slug not in ('.', '..') and path not in roster, path)
            check(entry['task_dir'] == path.relative_to(ROOT).as_posix(), path)
            spec = tomllib.loads((path / 'task.toml').read_text())
            meta = json.loads((path / 'meta.json').read_text())
            check(meta['id'] == slug and meta['track'] == spec['metadata']['track'] == track, path)
            check(spec['artifacts'] == meta['artifacts'] == ARTIFACTS[track], path)
            check(spec['environment']['network_mode'] == 'no-network', path)
            check(spec['verifier']['environment_mode'] == 'separate', path)
            visual = track == 'art' or (track == 'content' and 'map' in meta['tags'])
            check(bool(meta.get('judge')) == visual == (path / 'tests/capture.mjs').exists(), path)
            declared = {k.removeprefix('visual_judge_'): v for k, v in spec['metadata'].items()
                        if k.startswith('visual_judge_')}
            check(declared == (VISUAL_JUDGE if visual else {}), path)
            ids = []
            if visual:
                card = json.loads((path / 'tests/scorecard.json').read_text())
                ids = [q['id'] for q in card['rubric']]
                check(len(set(ids)) == len(ids) == (5 if 'set' in meta['tags'] else 4), path)
            roster[path] = ids
    check(Counter(map(len, roster.values())) == {0: 191, 4: 87, 5: 16}, manifest)
    check(set(p.parent for p in (BENCH / 'tasks').glob('*/*/task.toml')) == set(roster), manifest)
    return roster


def reward(folder, ids):
    path = folder / 'reward.json'
    if not path.exists():
        return None
    result = terra.parse(path.read_bytes())
    if not ids:
        value = result['reward']
        check(type(value) in (int, float) and value in (0, 1), path)
        return value
    packet_file = folder / 'visual.json'
    if not packet_file.exists():
        return None
    data = packet_file.read_bytes()
    packet = terra.parse(data)
    if packet['status'] == 'program_failed':
        check(result['program_pass'] == 0, path)
        return terra.evaluate(packet)['reward']
    terra.validate(packet)
    check(packet['ids'] == ids and result['program_pass'] == 1, path)
    # Older verifier bundles do not include a separate judge declaration.
    declaration = folder / 'visual-judge.json'
    if declaration.exists():
        check(terra.parse(declaration.read_bytes()) == VISUAL_JUDGE, declaration)
    review = folder / 'terra.json'
    if not review.exists():
        return None
    score = terra.parse(review.read_bytes())
    if score['status'] == 'pending':
        return None
    check(score['status'] == 'scored' and score['model'] == terra.MODEL, review)
    check(score['effort'] == terra.EFFORT, review)
    check(score['packet_sha256'] == sha256(data).hexdigest(), review)
    answers = terra.verdict(json.dumps({'answers': score['answers']}), ids)
    value = sum(q['pass'] for q in answers) / len(ids)
    check(score['reward'] == value, review)
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--results', type=Path, help='Private root with TRACK/ID verifier files')
    args = parser.parse_args()
    roster = load_roster()
    print('294 tasks verified. 191 program only, 103 with deferred visual scoring.')
    print(f'Visual judge: {terra.MODEL} ({terra.EFFORT}), after program checks on 93 Art and 10 Content maps.')
    if args.results is None:
        return 0
    scores = defaultdict(list)
    pending = []
    for path, ids in roster.items():
        track = path.parent.name
        folder = args.results / track / path.name
        value = reward(folder, ids)
        if (value is None and ids and (folder / 'reward.json').is_file()
                and (folder / 'visual.json').is_file() and not (folder / 'terra.json').exists()):
            pending.append(folder)
        if value is not None:
            scores[track].append(value)
    if pending:
        print(f'{len(pending)} visual packets awaiting review. No model called.')
        print('Run on a trusted host with authorization for model usage:')
        for folder in pending:
            print(shlex.join(['python3', 'games/openworld/ai/bench/judge/terra.py',
                              str(folder / 'visual.json'), '--live', '--out', str(folder / 'terra.json')]))
    for track, count in TRACKS.items():
        values = scores[track]
        mean = f'{100 * sum(values) / len(values):.2f}' if values else 'pending'
        print(f'{track}: {len(values)}/{count} measured, mean {mean}')
    values = [n for group in scores.values() for n in group]
    if len(values) != len(roster):
        print('Incomplete. No full-release score.')
        return 2
    print(f'All 294: {100 * sum(values) / len(values):.2f}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
