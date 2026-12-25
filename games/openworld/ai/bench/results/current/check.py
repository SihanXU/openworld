"""Cross-check the offline leaderboard against the public scores and active prompts."""
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
TRACKS = ["rule", "code", "content", "art"]


def records(name):
    with (HERE / name).open(encoding="utf8") as stream:
        return list(csv.DictReader(stream))


def identity(row):
    return row["harness"], row["model"], row["effort"].lower()


def main():
    html = (HERE / "index.html").read_text()
    (cards, _), _ = json.JSONDecoder().raw_decode(html.split("const [data,images]=", 1)[1])
    runs, _ = json.JSONDecoder().raw_decode(html.split("const runsData=", 1)[1])
    keys = [c["key"] for c in cards]
    tasks = HERE.parents[1] / "tasks"
    assert len(keys) == 294 and set(keys) == {
        p.parent.relative_to(tasks).as_posix() for p in tasks.glob("*/*/instruction.md")
    }
    for card in cards:
        prompt = tasks / card["key"] / "instruction.md"
        assert card["en"].strip() == prompt.read_text().strip(), prompt
    points = defaultdict(dict)
    for row in records("tasks.csv"):
        task = row["track"] + "/" + row["task"]
        values = points[identity(row)]
        assert task in keys and task not in values
        value = float(row["score"])
        assert 0 <= value <= 100
        values[task] = value
    scores = records("scores.csv")
    board = {(r["h"], r["m"], r["e"].lower()): r for r in runs}
    assert len(board) == len(scores) == len(runs) == 27
    assert sum(len(p) for p in points.values()) == 5911
    assert len(points) == 21
    for row in scores:
        key = identity(row)
        item = board.pop(key)
        n = [int(row[c]) for c in ["graded"] + [t + "_n" for t in TRACKS]]
        s = [float(row[c]) for c in ["mean"] + TRACKS]
        assert n == item["n"] and s == item["s"] and sum(n[1:]) == n[0]
        if key not in points:
            assert "p" not in item and row["source"] == "reported summary, not rescored"
            assert round(sum(a * b for a, b in zip(n[1:], s[1:])) / n[0], 2) == s[0]
            continue
        values = points[key]
        assert item["p"] == [values.get(k) for k in keys]
        counts = Counter(k.split("/")[0] for k in values)
        assert n == [len(values)] + [counts[t] for t in TRACKS]
        assert s[0] == round(mean(values.values()), 2)
        for t, expected in zip(TRACKS, s[1:]):
            assert expected == round(mean(v for k, v in values.items() if k.startswith(t + "/")), 2)
    print("Verified 294 prompts, 5,911 task scores and 27 configurations including six summaries.")


if __name__ == "__main__":
    main()
