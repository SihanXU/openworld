"""Verify published scores and offline reports against the pinned task packages."""

import base64
from collections import Counter
import csv
import hashlib
import json
from pathlib import Path
from statistics import mean
import sys

HERE = Path(__file__).resolve().parent
BENCH = HERE.parent
sys.path.insert(0, str(BENCH))
from check_release import load_roster
from code_terminal import prompt_for
from code_review import stable, SUITE

RELEASE = "5d1c71e43f22aefa36b567613447ec4d11a2e43c"
# SHA-256 of sorted task paths and stripped English instructions at RELEASE.
# The archived Fieldbook must match that revision even as active prompts evolve.
RELEASE_TEXT = "951a84c33a3b63ec7432f9231d8c5b9ce7f3ea32da44da70465e5681d771b1f6"
EFFORTS = ("low", "medium", "high", "xhigh")


def rows(name, total):
    with (HERE / f"OpenWorld-{name}.csv").open(encoding="utf-8-sig", newline="") as f:
        records = list(csv.DictReader(f))
    assert len(records) == total
    return records


def embedded(html, marker):
    return json.JSONDecoder().raw_decode(html.split(marker, 1)[1])[0]


def fieldbook(roster):
    page = (HERE / "OpenWorld-Fieldbook.html").read_text()
    cards, images = embedded(page, "const [data,images]=")
    scores = embedded(page, "const bookScores=")
    assert len(cards) == len(scores) == len(roster) == 294
    assert (
        {c["path"] for c in cards}
        == set(scores)
        == {p.relative_to(BENCH).as_posix() for p in roster}
    )
    used = set()
    digest = hashlib.sha256()
    manuals = hashlib.sha256()
    for card in sorted(cards, key=lambda c: c["path"]):
        task = BENCH / card["path"]
        assert card["path"] == "tasks/" + card["key"]
        assert card["zh"].strip()
        digest.update((card["path"] + "\0" + card["en"].strip() + "\0").encode())
        starter = task / "environment/workspace"
        if card.get("manual"):
            # The historical handbook files are no longer in agent workspaces.
            body = card["manual"]["en"].strip()
            manuals.update((card["path"] + "\0" + body + "\0").encode())
        for name, value, *_ in card["refs"]:
            source = starter / name
            assert source.resolve().is_relative_to(starter.resolve())
            if type(value) is int:
                assert source.read_bytes() == base64.b64decode(
                    images[value], validate=True
                )
                used.add(value)
            else:
                assert value == json.loads(source.read_text())["map"]["rows"]
    assert digest.hexdigest() == RELEASE_TEXT
    assert manuals.hexdigest() == "5c783421ebd0e4bdbab53bd89208308920c27f2d874e2503155740ffe6e2b2cb"
    assert used == set(range(len(images)))
    return scores


def code_results(report):
    by_id = {}
    prompts = {
        k: hashlib.sha256(prompt_for(BENCH / "tasks/code" / k).encode()).hexdigest()
        for k in report["code"]
    }
    assert len(prompts) == 40
    for src, size in [("Code-40-Medium", 360), ("Code-Efforts", 280)]:
        seen = set()
        for r in rows(src, size):
            m, e, k = r["model"], r["effort"], r["task"]
            key = m, e, k
            assert key not in seen and r == by_id.setdefault(key, r)
            seen.add(key)
            arm = m if src == "Code-40-Medium" else m + "@" + e
            assert (
                (e == "medium" and m in report["models"])
                if src == "Code-40-Medium"
                else arm in report["arms"]
            )
            assert r["release"] == RELEASE and r["prompt_sha256"] == prompts[k]
            t = BENCH / "tasks/code" / k
            assert (
                r["source_revision"]
                == json.loads((t / "meta.json").read_text())["commit"]
            )
            tests = json.loads((t / "tests/code.json").read_text())
            counts = [len(tests[kind]) for kind in ("FAIL_TO_PASS", "PASS_TO_PASS")]
            assert counts == [int(r["required_total"]), int(r["regression_total"])]
            result = report["code"][k]["by"][arm]
            assert 0 <= int(r["terminal_calls"]) == result[1] <= 24
            for prefix, i in [("", 0), ("reviewed_", 6)]:
                passed = [
                    int(r[prefix + n + "_pass"]) for n in ("required", "regression")
                ]
                assert passed == result[2:4] if i == 0 else passed == result[7:9]
                assert (
                    int(r[prefix + "points"])
                    == result[i] * 100
                    == 100 * int(passed == counts)
                )
            if result[0] != result[6]:
                assert k == "necromancer-advancement" and int(r["label_mismatches"]) > 0
    assert len(by_id) == 560
    assert stable(SUITE + "a (A)") == stable(SUITE + "a (B)") != stable(SUITE + "b (A)")
    assert stable(SUITE + "a (A)") != stable("other::a (A)")
    return by_id


def art_results(report, roster):
    records = {}
    for r in rows("Art-Terra-High", 567):
        m, e, k = r["model"], r["effort"], r["task"]
        group = (
            "pilot-" + m
            if r["group"] == "terminal-pilot"
            else ("sol-" if m.endswith("-sol") else "") + e
        )
        assert r["release"] == RELEASE and (group, k) not in records
        records[group, k] = r
    assert Counter(g for g, _ in records) == Counter(
        {g: 1 if g.startswith("pilot-") else 93 for g in report["art"]}
    )
    n = 0
    for g, items in report["art"].items():
        assert len({t["k"] for t in items}) == len(items)
        for t in items:
            r = records[g, t["k"]]
            assert (
                float(r["new_terra_high"]) == t["score"]
                and float(r["old_terra_low"]) == t["old"]
            )
            assert bool(int(r["program_pass"])) == ("review" in t)
            if "review" in t:
                n += 1
                assert r["reviewer"] == "gpt-6.1-terra"
                ids = roster[BENCH / "tasks/art" / t["k"]]
                assert [q[0] for q in t["review"]] == ids
                assert t["score"] == 100 * sum(q[2] for q in t["review"]) / len(ids)
                assert r["criteria_passed"] == "|".join(
                    q[0] for q in t["review"] if q[2]
                )
            else:
                assert t["score"] == 0 and t["fail"] and "img" not in t
    assert n == 320
    return records


def main():
    if not __debug__:
        raise RuntimeError("Checks require Python without -O")
    roster = load_roster()
    scores = fieldbook(roster)
    report = embedded(
        (HERE / "OpenWorld-Code-Art-High.html").read_text(), "const data="
    )
    assert report["release"] == RELEASE
    code = code_results(report)
    art = art_results(report, roster)
    table = rows("Scoreboard", 7)
    assert {r["model"] + "@" + r["effort"] for r in table} == set(report["arms"])
    for r in table:
        m, e = r["model"], r["effort"]
        tag = m.split("-")[-1]
        i = EFFORTS.index(e)
        group = ("sol-" if tag == "sol" else "") + e
        points = {}
        for path, s in scores.items():
            _, track, k = path.split("/")
            value = s[tag][i]
            if track == "code":
                assert value * 100 == int(code[m, e, k]["reviewed_points"])
            if track == "art" and group != "low":
                assert value * 100 == float(art[group, k]["new_terra_high"])
            if value is not None:
                assert 0 <= value <= 1
                points[path] = value * 100
        assert len(points) == int(r["measured"])
        assert round(mean(points.values()), 2) == float(r["mean"])
        for track in ("rule", "code", "content", "art"):
            assert round(
                mean(
                    v for k, v in points.items() if k.startswith("tasks/" + track + "/")
                ),
                2,
            ) == float(r[track])
    print(
        "Verified 294 cards, 560 distinct Code submissions, 567 Art records and 7 score rows."
    )


if __name__ == "__main__":
    main()
