"""Build the site's data files from the chess-studies reports.

The site never computes a result: every number it shows is read here from the
tables a study tracks in chess-studies (studies/<name>/reports/tables/) and
written to data/<study>.json, which the pages load.

    python tools/build_data.py --source ../chess-studies

Needs python-chess, only to turn the trap lines into board positions.
"""
from __future__ import annotations

import argparse
import csv
import json
from pathlib import Path

import chess

SITE = Path(__file__).resolve().parent.parent

#: Lichess groups games by the average rating of both players.
RATING_GROUPS = ["<1200", "1200-1599", "1600-1999", "2000+"]

#: A quarter resting on fewer games than this is left out, as in the report's figures.
MIN_GAMES = 30

#: A difference of 0.01 in score is about 7 rating points (tilt report, "The data").
POINTS_PER_SCORE = 700

#: The traps the report follows, in its words. "event" is the trap's video, or
#: the 2020 boom for the traps without one.
TRAP_NAMES = {
    "stafford": "Stafford Gambit",
    "englund-rosen": "Englund Gambit, Rosen's trap",
    "englund": "Englund Gambit, 6.Bc3",
    "fishing-pole": "Fishing Pole",
    "blackburne-shilling": "Blackburne Shilling Gambit",
    "lasker": "Lasker trap",
    "caro-kann-smothered": "Caro-Kann smothered mate",
    "kieninger": "Kieninger trap",
    "siberian": "Siberian trap",
    "noahs-ark": "Noah's Ark trap",
    "scholars-mate": "Scholar's mate",
}

#: Lines shown on the boards. The first part of each, up to the bait, is the
#: study's own line (trap_immunity/traps.py); build() checks it.
BOARD_LINES = {
    "stafford": {
        "study_line": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5",
        "shown": "e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6 d3 Bc5 Bg5 Nxe4 Bxd8 Bxf2+ Ke2 Bg4#",
    },
    "scholars-mate": {
        "study_line": "e4 e5 Bc4 Nc6 Qh5",
        "shown": "e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#",
    },
}


def read_csv(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def rounded(value: str, digits: int = 4) -> float | None:
    return None if value in ("", None) else round(float(value), digits)


def board_line(moves: str) -> list[dict]:
    """Each ply of a line: its SAN, the squares it joins, and the position after it."""
    board = chess.Board()
    plies = [{"san": None, "from": None, "to": None, "fen": board.board_fen()}]
    for san in moves.split():
        move = board.parse_san(san)
        written = board.san(move)
        board.push(move)
        plies.append({
            "san": written,
            "from": chess.square_name(move.from_square),
            "to": chess.square_name(move.to_square),
            "fen": board.board_fen(),
        })
    return plies


def check_study_line(source: Path, slug: str, line: str) -> None:
    traps_py = (source / "studies/trap-immunity/src/trap_immunity/traps.py").read_text(encoding="utf-8")
    if f'_line("{line}")' not in traps_py:
        raise SystemExit(f"{slug}: the line {line!r} is not the study's any more, check BOARD_LINES")


def quarterly(rows: list[dict[str, str]], trap: str) -> dict:
    """Entry rate and fall rate by quarter and rating group, with their 95% intervals."""
    series = {}
    for group in RATING_GROUPS:
        points = []
        for row in rows:
            if row["trap"] != trap or row["group"] != group:
                continue
            fall_ok = int(row["bait_games"]) >= MIN_GAMES
            entry_ok = row["entry_games"] != "" and int(row["entry_games"]) >= MIN_GAMES
            points.append({
                "x": rounded(row["midpoint"], 3),
                "quarter": row["period"],
                "entry": rounded(row["entry_rate"]) if entry_ok else None,
                "entry_lo": rounded(row["entry_rate_low"]) if entry_ok else None,
                "entry_hi": rounded(row["entry_rate_high"]) if entry_ok else None,
                "fall": rounded(row["fall_rate"]) if fall_ok else None,
                "fall_lo": rounded(row["fall_rate_low"]) if fall_ok else None,
                "fall_hi": rounded(row["fall_rate_high"]) if fall_ok else None,
                "bait_games": int(row["bait_games"]),
                "per_10000": rounded(row["frequency"], 2),
            })
        series[group] = sorted(points, key=lambda point: point["x"])
    return series


def build_traps(source: Path) -> dict:
    tables = source / "studies/trap-immunity/reports/tables"
    lichess = read_csv(tables / "lichess_rates.csv")
    before_after = [
        {
            "trap": row["trap"],
            "name": TRAP_NAMES[row["trap"]],
            "group": row["group"],
            "event": row["event"],
            "event_kind": row["event_kind"],
            "before": rounded(row["before_rate"]),
            "after": rounded(row["after_rate"]),
            "change": rounded(row["change"]),
            "change_lo": rounded(row["change_low"]),
            "change_hi": rounded(row["change_high"]),
            "before_games": int(row["before_games"]),
            "after_games": int(row["after_games"]),
        }
        for row in read_csv(tables / "before_after.csv")
        if row["site"] == "lichess" and row["group"] in ("1200-1599", "1600-1999")
    ]
    boards = {}
    for slug, lines in BOARD_LINES.items():
        check_study_line(source, slug, lines["study_line"])
        boards[slug] = {
            "bait_ply": len(lines["study_line"].split()),
            "plies": board_line(lines["shown"]),
        }
    return {
        "groups": RATING_GROUPS,
        "stafford": quarterly(lichess, "stafford"),
        "before_after": before_after,
        "boards": boards,
    }


def estimates(path: Path, outcome: str = "surplus", scale: float = POINTS_PER_SCORE) -> list[dict]:
    """Rows of one outcome, with the estimate and its interval also given in rating points."""
    rows = []
    for row in read_csv(path):
        if row["outcome"] != outcome:
            continue
        rows.append({
            "term": row["term"],
            "estimate": rounded(row["estimate"]),
            "lo": rounded(row["ci_low"]),
            "hi": rounded(row["ci_high"]),
            "points": round(float(row["estimate"]) * scale, 1),
            "points_lo": round(float(row["ci_low"]) * scale, 1),
            "points_hi": round(float(row["ci_high"]) * scale, 1),
        })
    return rows


def build_tilt(source: Path) -> dict:
    tables = source / "studies/tilt/reports/tables"
    sample = json.loads((tables / "sample.json").read_text(encoding="utf-8"))
    spread = {row["outcome"]: row for row in read_csv(tables / "profiles_spread.csv")}["surplus"]
    return {
        "points_per_score": POINTS_PER_SCORE,
        "sample": {
            "players": sample["players"],
            "games": sample["live_games"],
            "median_gap_seconds": sample["median_gap_seconds"],
        },
        "main": estimates(tables / "main_effects.csv"),
        "streak": estimates(tables / "by_streak.csv"),
        "cadence": estimates(tables / "by_cadence.csv"),
        "rating": estimates(tables / "by_rating_group.csv"),
        "gap": estimates(tables / "by_gap.csv"),
        "persistence": estimates(tables / "persistence.csv"),
        "thirds": [row for row in estimates(tables / "profiles_cross_half.csv")
                   if row["term"] in ("most", "middle", "least")][:3],
        "spread": {
            "players": int(spread["players"]),
            "share_negative": rounded(spread["share_negative"], 3),
            "most_third": round(float(spread["most_third_mean"]) * POINTS_PER_SCORE, 1),
            "least_third": round(float(spread["least_third_mean"]) * POINTS_PER_SCORE, 1),
            "clearly_negative": int(spread["clearly_negative"]),
            "clearly_positive": int(spread["clearly_positive"]),
        },
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, default=SITE.parent / "chess-studies",
                        help="the chess-studies repository (default: next to this one)")
    args = parser.parse_args()
    out = SITE / "data"
    out.mkdir(exist_ok=True)
    for name, build in (("traps", build_traps), ("tilt", build_tilt)):
        path = out / f"{name}.json"
        path.write_text(json.dumps(build(args.source), separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"wrote {path.relative_to(SITE)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
