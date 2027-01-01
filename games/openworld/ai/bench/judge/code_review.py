"""Post-process native Vitest results. Keep the original reward available."""

import json, re
from pathlib import Path

SUITE = (
    "games/openworld/tools/test/actives.test.ts::each active skill does what it says "
)


def stable(name):
    if not name.startswith(SUITE):
        return name
    match = re.fullmatch(r"([a-z][a-z0-9-]*) \(([^()]+)\)", name[len(SUITE) :])
    return SUITE + match[1] if match else name


def audit(d, card, task):
    # Same verdicts, same checks. Match the dynamic skill label by file, suite and unique skill ID.
    data = json.loads((d / "ver/cache/results.json").read_text())
    checks = [
        (
            Path(g["name"]).relative_to((d / "ver/app").resolve()).as_posix()
            + "::"
            + a["fullName"],
            a["status"],
        )
        for g in data["testResults"]
        for a in g["assertionResults"]
    ]
    assert len(dict(checks)) == len(checks)
    expected = card["FAIL_TO_PASS"] + card["PASS_TO_PASS"]
    assert len(expected) == len(set(expected))
    seen = dict(checks)
    count = lambda key: sum(seen.get(n) == "passed" for n in card[key])
    raw = (count("FAIL_TO_PASS"), count("PASS_TO_PASS"))
    if task != "necromancer-advancement" or not seen:
        return raw, 0
    stable_expected = {stable(n) for n in expected}
    stable_actual = {stable(n): v for n, v in checks}
    assert len(stable_expected) == len(expected) and len(stable_actual) == len(checks)
    if stable_expected != set(stable_actual):
        return raw, 0
    missing = set(expected) - seen.keys()
    extra = seen.keys() - set(expected)
    assert all(stable(n) != n for n in missing | extra)
    assert {stable(n) for n in missing} == {stable(n) for n in extra}
    corrected = tuple(
        sum(stable_actual.get(stable(n)) == "passed" for n in card[group])
        for group in ("FAIL_TO_PASS", "PASS_TO_PASS")
    )
    return corrected, len(missing)
