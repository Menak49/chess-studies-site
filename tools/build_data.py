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


def interval(row: dict[str, str], est: str, lo: str, hi: str, digits: int = 4) -> dict:
    return {"est": rounded(row[est], digits), "lo": rounded(row[lo], digits), "hi": rounded(row[hi], digits)}


def build_peaks(source: Path) -> dict:
    tables = source / "studies/rating-peaks/reports/tables"
    chance = [
        {
            "gain": int(row["gain"]),
            "climbs": int(float(row["played"])),
            "luck": rounded(row["share_constant"]),
            "luck_lo": rounded(row["share_constant_low"]),
            "luck_hi": rounded(row["share_constant_high"]),
            "luck_trend": rounded(row["share_slow"]),
            "falls": int(float(row["falls"])),
        }
        for row in read_csv(tables / "chance.csv") if row["cadence"] == "all"
    ]
    paths = {}
    for row in read_csv(tables / "paths.csv"):
        se = float(row["se"]) * 1.96
        paths.setdefault(row["who"], []).append({
            "x": int(row["day"]),
            "y": rounded(row["mean"], 1),
            "lo": round(float(row["mean"]) - se, 1),
            "hi": round(float(row["mean"]) + se, 1),
        })

    def followup(name: str) -> list[dict]:
        return [
            {
                "grouping": row["grouping"],
                "group": row["group"],
                "climbs": int(row["climbs"]),
                "dip": rounded(row["dip"], 1),
                "height": rounded(row["height"], 1),
                "change": rounded(row["change"], 1),
                "control_change": rounded(row["control_change"], 1),
                "excess": interval(row, "excess", "excess_low", "excess_high", 1),
                "kept": interval(row, "kept", "kept_low", "kept_high", 3) if row["kept"] else None,
            }
            for row in read_csv(tables / name)
        ]

    accuracy = {row["estimate"]: interval(row, "value", "low", "high", 3) for row in read_csv(tables / "accuracy.csv")}
    habits = {row["who"]: row for row in read_csv(tables / "habits.csv")}
    sample = read_csv(tables / "sample.csv")[0]
    return {
        "sample": {"players": int(sample["players"]), "games": int(sample["games"]), "climbs": int(sample["climbs"]),
                   "followed": int(sample["followed"])},
        "chance": chance,
        "paths": paths,
        "followup": followup("followup.csv"),
        "followup_any": followup("followup_any_control.csv"),
        "accuracy": accuracy,
        "habits": {
            who: {
                "games_per_day": rounded(row["games_per_day_ratio"], 2),
                "think": rounded(row["think_ratio"], 2),
                "still_playing": rounded(row["still_playing"], 3),
            }
            for who, row in habits.items()
        },
    }


def build_rust(source: Path) -> dict:
    tables = source / "studies/rust/reports/tables"
    strength = []
    for row in read_csv(tables / "second_strength.csv"):
        strength.append({
            "sample": row["sample"],
            "group": row["group"],
            "measure": row["measure"],
            "breaks": int(row["breaks"]),
            "after_break": rounded(row["after_break"], 1),
            "after_pause": rounded(row["after_pause"], 1),
            "difference": interval(row, "difference", "difference_low", "difference_high", 4),
        })
    speed = [
        {"length": row["length"], "games": f'{row["from_game"]}-{row["to_game"]}' if row["from_game"] != row["to_game"] else row["from_game"],
         "k": rounded(row["k_median"], 1)}
        for row in read_csv(tables / "rating_speed.csv")
    ]
    spread = {row["group"]: {k: rounded(row[k], 0) for k in ("spread", "spread_luck", "spread_players", "rating_swing")}
              for row in read_csv(tables / "second_spread.csv")}
    return {"strength": strength, "speed": speed, "spread": spread}


def build_cheaters(source: Path) -> dict:
    tables = source / "studies/cheaters/reports/tables"
    prevalence = {row["site"]: row for row in read_csv(tables / "prevalence.csv")
                  if row["cadence"] == "all" and row["level"] == "all"}
    cost = {row["site"]: row for row in read_csv(tables / "net_cost.csv")
            if row["cadence"] == "all" and row["level"] == "all"}
    refunds = {row["site"]: row for row in read_csv(tables / "refunds.csv")
               if row["cadence"] == "all" and row["level"] == "all"}
    month = {
        site: {
            "players": int(prevalence[site]["players"]),
            "games_per_player": round(int(prevalence[site]["games"]) / int(prevalence[site]["players"]), 1),
            "flagged_games_per_player": round(int(prevalence[site]["games_vs_flagged"]) / int(prevalence[site]["players"]), 1),
            "share": interval(prevalence[site], "share_vs_flagged_pct", "ci_low", "ci_high", 2),
            "met_one": rounded(prevalence[site]["players_meeting_one_pct"], 1),
            "points_before": interval(cost[site], "points_per_month_before_refunds", "before_ci_low", "before_ci_high", 1),
            "refunded": interval(refunds[site], "refunded_pct", "ci_low", "ci_high", 1),
            "deficit": interval(cost[site], "lasting_deficit_after_refunds", "deficit_after_ci_low", "deficit_after_ci_high", 2),
            "deficit_before": rounded(cost[site]["lasting_deficit_before_refunds"], 2),
        }
        for site in ("chess.com", "Lichess")
    }
    results = [
        {"site": row["site"], "opponent": row["opponent"], "games": int(row["games"]),
         "score": rounded(row["score_pct"], 1), "expected": rounded(row["expected_pct"], 1),
         **interval(row, "score_minus_expected_pct", "ci_low", "ci_high", 2)}
        for row in read_csv(tables / "results_vs_flagged.csv") if row["cadence"] == "all" and row["level"] == "all"
    ]
    cadence = [
        {"site": row["site"], "cadence": row["cadence"], "games": int(row["games"]),
         "share": interval(row, "share_vs_flagged_pct", "share_ci_low", "share_ci_high", 2),
         "score": interval(row, "score_minus_expected_pct", "score_ci_low", "score_ci_high", 1),
         "refunded": interval(row, "refunded_pct", "refunded_ci_low", "refunded_ci_high", 1),
         "deficit": interval(row, "lasting_deficit_after_refunds", "deficit_ci_low", "deficit_ci_high", 2)}
        for row in read_csv(tables / "by_cadence.csv")
    ]
    lag = [
        {"lag": row["last_game_to_ban"], "losses": int(row["losses_to_banned"]),
         **interval(row, "refunded_pct", "ci_low", "ci_high", 1)}
        for row in read_csv(tables / "refunds_by_lag.csv")
    ]
    return {"month": month, "results": results, "cadence": cadence, "lag": lag}


def build_gaps(source: Path) -> dict:
    tables = source / "studies/calibration/reports/tables"
    curve = [
        {"site": row["site"], "cadence": row["cadence"], "gap": row["gap"], "games": int(row["games"]),
         "expected": rounded(row["expected"]), "observed": rounded(row["observed"]),
         "surplus": interval(row, "surplus", "surplus_low", "surplus_high", 2),
         "gap_as_scored": rounded(row["gap_as_scored"], 0)}
        for row in read_csv(tables / "curve.csv")
    ]
    fits = [
        {"grouping": row["grouping"], "site": row["site"], "cadence": row["cadence"], "group": row["group"],
         "b": interval(row, "b", "b_low", "b_high", 3),
         "white": interval(row, "white_points", "white_points_low", "white_points_high", 1)}
        for row in read_csv(tables / "fit.csv") if row["grouping"] in ("cadence", "year")
    ]
    return {"curve": curve, "fits": fits}


def monthly_x(month: str) -> float:
    year, number = month.split("-")
    return round(int(year) + (int(number) - 0.5) / 12, 4)


def build_points(source: Path) -> dict:
    tables = source / "studies/rating-inflation/reports/tables"
    regulator = {}
    for row in read_csv(tables / "lichess_dumps.csv"):
        if row["speed"] not in ("bullet", "blitz", "rapid") or row["ratio"] == "":
            continue
        se = float(row["ratio_se"]) * 1.96
        regulator.setdefault(row["speed"], []).append({
            "month": row["month"],
            "x": monthly_x(row["month"]),
            "y": rounded(row["ratio"]),
            "lo": round(float(row["ratio"]) - se, 4),
            "hi": round(float(row["ratio"]) + se, 4),
        })
    for points in regulator.values():
        points.sort(key=lambda p: p["x"])
    yearly = [
        {"year": int(row["year"]), "cadence": row["speed"], "ratio": rounded(row["ratio"]),
         "win": rounded(row["win_equal"], 1), "net_per_game": rounded(row["net_per_game"], 2),
         "settled_per_100": rounded(row["settled_gain_per_100"], 1)}
        for row in read_csv(tables / "lichess_yearly.csv")
    ]
    k_by_year: dict[tuple[int, str], list[float]] = {}
    for row in read_csv(tables / "chesscom_k.csv"):
        k_by_year.setdefault((int(row["month"][:4]), row["cadence"]), []).append(float(row["k"]))
    chesscom_k = [
        {"year": year, "cadence": cadence, "k": round(sum(ks) / len(ks), 2)}
        for (year, cadence), ks in sorted(k_by_year.items())
    ]
    newcomers = [
        {"year": int(row["joined_year"]), "cadence": row["cadence"], "median": rounded(row["start_median"], 0),
         "accounts": int(row["accounts"])}
        for row in read_csv(tables / "chesscom_newcomers.csv")
    ]
    return {"regulator": regulator, "yearly": yearly, "chesscom_k": chesscom_k, "newcomers": newcomers}


#: elo-drift pools, in the report's words.
POOLS = {("chesscom", "blitz"): "chess.com blitz", ("chesscom", "rapid"): "chess.com rapid",
         ("lichess", "blitz"): "Lichess blitz", ("lichess", "rapid"): "Lichess rapid"}

#: The one clock of each pool in part 1 of elo-drift.
FOCUS_CLOCKS = {"chess.com blitz": "3+0", "chess.com rapid": "15+10", "Lichess blitz": "3+0", "Lichess rapid": "10+0"}

#: The conversion table is fitted between these ratings (elo-drift, "Conversion table").
CONVERSION_RANGE = (500, 2800)


def build_drift(source: Path) -> dict:
    tables = source / "studies/elo-drift/reports/tables"

    def effects(name: str) -> dict:
        series = {}
        for row in read_csv(tables / name):
            pool = POOLS[(row["platform"], row["time_class"])]
            series.setdefault(pool, []).append({"year": int(row["year"]), **interval(row, "effect", "ci_low", "ci_high", 2)})
            reference = int(row["reference_year"])
        for points in series.values():
            points.append({"year": reference, "est": 0.0, "lo": None, "hi": None})
            points.sort(key=lambda p: p["year"])
        return series

    conversion = [
        {"from": row["from"], "rating": int(row["rating"]), "to": row["to"],
         "est": rounded(row["equivalent"], 0), "lo": rounded(row["ci_low"], 0), "hi": rounded(row["ci_high"], 0),
         "extrapolated": row["extrapolated"] == "True",
         "outside": not CONVERSION_RANGE[0] <= float(row["equivalent"]) <= CONVERSION_RANGE[1],
         "people": int(row["people"]), "source": row["source"]}
        for row in read_csv(tables / "conversion_table.csv")
    ]
    first = [
        {"cadence": row["time_class"], "label": row["label"], **interval(row, "gap", "ci_low", "ci_high", 2)}
        for row in read_csv(tables / "first_study_gaps.csv")
    ]
    return {
        "clocks": FOCUS_CLOCKS,
        "focus": effects("focus_year_effects.csv"),
        "all": effects("year_effects.csv"),
        "conversion": conversion,
        "first_study": first,
    }


BUILDS = (
    ("traps", build_traps), ("tilt", build_tilt), ("peaks", build_peaks), ("rust", build_rust),
    ("cheaters", build_cheaters), ("gaps", build_gaps), ("points", build_points), ("drift", build_drift),
)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--source", type=Path, default=SITE.parent / "chess-studies",
                        help="the chess-studies repository (default: next to this one)")
    args = parser.parse_args()
    out = SITE / "data"
    out.mkdir(exist_ok=True)
    for name, build in BUILDS:
        path = out / f"{name}.json"
        path.write_text(json.dumps(build(args.source), separators=(",", ":")) + "\n", encoding="utf-8")
        print(f"wrote {path.relative_to(SITE)} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
