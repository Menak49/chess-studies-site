"""Write the studies list into every page: the header, the pairings, the game
header of each study, the previous/next links and the puzzle.

The list of studies lives here and only here. To add a study: write its page,
add one entry to STUDIES, then run

    python tools/nav.py

Each page holds generated blocks between marker comments:
  <!-- studies-menu -->  the header links and the pairings dialog (every page)
  <!-- game-header -->   the seven tags of the study, as on a scoresheet (study pages)
  <!-- pager -->         previous and next study (study pages)
  <!-- pairings -->      the pairings sheet (home page)
  <!-- puzzles -->       the questions and the scoresheet (puzzle page)
"""
from __future__ import annotations

import html
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent

#: Sections in the order the pairings show them.
GROUPS = ["How people play", "How ratings work"]

#: In board order. result: 1-0 the answer is yes, 0-1 it is no, ½-½ it depends.
#: short is the answer in a line, answer the home page's sentence (the puzzle
#: shows it once you have guessed). sample, site and date are the study's data.
#: choices are the puzzle's answers, correct the index of the right one.
STUDIES = [
    dict(page="opening-traps.html", group="How people play",
         question="Do players learn opening traps?", result="½-½",
         short="Yes, when a video makes a trap famous. Traps nobody made famous barely moved.",
         answer="Yes, when a video makes a trap famous. After Eric Rosen's Stafford Gambit video, the share of victims who fell for it was roughly halved at 1200 to 1999. Most traps nobody made famous barely moved.",
         sample="Eleven traps", site="Lichess and chess.com", date="2018 to 2025",
         choices=["Yes, they learn every trap", "No, they keep falling for them", "Only the traps a video made famous"], correct=2),
    dict(page="tilt.html", group="How people play",
         question="Is the game after a loss worse?", result="1-0",
         short="Yes, by about 9 rating points, and 16 after three losses in a row.",
         answer="Yes, by about 9 rating points, and 16 after three losses in a row. Starting the next game a minute later changes nothing. A break of a few hours removes most of it.",
         sample="972 players, 5 million games", site="chess.com", date="Nov 2024 to Oct 2026",
         choices=["Yes", "No", "Only after three losses in a row"], correct=0),
    dict(page="rust.html", group="How people play",
         question="Do chess players get rusty?", result="1-0",
         short="Yes, after a month or more away: about 28 points in the first ten games. A first sample showed none.",
         answer="Yes, after a month or more away: about 28 rating points below similar players in the first ten games, still 17 after a hundred. A first sample showed no rust, and we do not know why.",
         sample="1,440 breaks of a month or more", site="chess.com", date="Nov 2024 to Oct 2026",
         choices=["Yes, after a month or more away", "No", "Only after a year away"], correct=0),
    dict(page="rating-peaks.html", group="How people play",
         question="Is a rating peak real?", result="½-½",
         short="Mostly: a third of a 200-point climb lasts, but the engine sees no better moves.",
         answer="Mostly, at 200 points in a month: luck alone makes one such climb in six, and a third of the height lasts. But the engine sees no better moves behind it.",
         sample="5,552 climbs by 787 players", site="chess.com", date="Nov 2024 to Oct 2026",
         choices=["Yes, all of it lasts", "No, it is only luck", "Partly: some of it lasts, but the moves are no better"], correct=2),
    dict(page="rating-gaps.html", group="How ratings work",
         question="Is a rating gap worth what the sites say?", result="0-1",
         short="No. The favourite scores less than the gap predicts, on both sites.",
         answer="No. The favourite scores less than the gap predicts, at every gap and on both sites: 82% instead of 88% for 300 points on Lichess, 71% on chess.com. And it gets worse every year.",
         sample="32 million Lichess and 6 million chess.com games", site="Lichess and chess.com", date="2014 to 2026",
         choices=["Yes", "No, the favourite scores less", "No, the favourite scores more"], correct=1),
    dict(page="cheaters.html", group="How ratings work",
         question="What do cheaters cost honest players?", result="0-1",
         short="Almost no rating: about half a point at any moment.",
         answer="Almost no rating. Most players meet one every month, and few lost points come back, but a rating corrects itself: it sits about half a point lower than without cheaters.",
         sample="648 players, every game of the month", site="Lichess and chess.com", date="July 2026",
         choices=["Dozens of points", "About ten points", "Almost nothing"], correct=2),
    dict(page="rating-inflation.html", group="How ratings work",
         question="Do the sites hand out more points in some years?", result="½-½",
         short="chess.com does not. Lichess adds a little to every win, by hand.",
         answer="chess.com does not: one rule for twelve years. Lichess adds a little to every win and has changed the dose by hand, up to 7% in rapid in 2019 to 2021.",
         sample="36.7 million Lichess games, 12.1 million chess.com rating changes", site="Lichess and chess.com", date="2014 to 2026",
         choices=["Yes, both sites do", "No, neither does", "Only Lichess, by hand"], correct=2),
    dict(page="rating-drift.html", group="How ratings work",
         question="Is a 1500 today worth a 1500 in 2014?", result="1-0",
         short="As far as the moves can tell, yes.",
         answer="As far as the moves can tell, yes: at a fixed clock nothing moved. And a chess.com rapid 1200 is about a Lichess rapid 1565; the page converts any rating.",
         sample="19,127 games re-scored with Stockfish", site="Lichess and chess.com", date="2014 to 2026",
         choices=["Yes", "No, today's 1500 plays worse", "No, today's 1500 plays better"], correct=0),
]

RESULTS_LEGEND = "1-0 the answer is yes, 0-1 it is no, ½-½ it depends."

BLOCK = {name: re.compile(rf"<!-- {name} -->.*?<!-- /{name} -->", re.S)
         for name in ("studies-menu", "game-header", "pager", "pairings", "puzzles")}
SCRIPT = '<script type="module" src="assets/js/menu.js"></script>'


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def by_group():
    for group in GROUPS:
        yield group, [(board, s) for board, s in enumerate(STUDIES, 1) if s["group"] == group]


def header(current: str | None) -> str:
    """The header links and the pairings dialog, searchable."""
    puzzle_mark = ' aria-current="page"' if current == "puzzle.html" else ""
    bodies = []
    for group, rows in by_group():
        lines = [f'          <tbody>\n            <tr class="section"><th scope="rowgroup" colspan="3">{group}</th></tr>']
        for board, s in rows:
            words = " ".join((s["question"], s["group"], s["short"], s["sample"], s["site"], s["date"])).lower()
            here = s["page"] == current
            row_class = ' class="current"' if here else ""
            mark = ' aria-current="page"' if here else ""
            lines.append(f'            <tr{row_class} data-search="{esc(words)}">'
                         f'<td class="board-no">{board}</td>'
                         f'<td><a href="{s["page"]}"{mark}>{s["question"]}</a></td>'
                         f'<td class="res">{s["result"]}</td></tr>')
        lines.append("          </tbody>")
        bodies.append("\n".join(lines))
    return f"""<!-- studies-menu -->
    <nav class="head-links" aria-label="Site">
      <a href="puzzle.html"{puzzle_mark}>Puzzle</a>
      <button type="button" class="menu-button" data-menu-button aria-haspopup="dialog">Studies <span class="count">{len(STUDIES)}</span></button>
    </nav>
    <dialog class="boards" aria-labelledby="boards-title">
      <div class="boards-top">
        <h2 id="boards-title">Pairings</h2>
        <button type="button" class="close">Close</button>
      </div>
      <label class="find">Find a study <input type="search" placeholder="tilt, rating, Lichess"></label>
      <table class="pairings">
        <thead><tr><th scope="col">Board</th><th scope="col">Question</th><th scope="col">Result</th></tr></thead>
{chr(10).join(bodies)}
      </table>
      <p class="empty" hidden>No study matches these words. Try a site, a year or a word from a question.</p>
      <p class="legend-results">{RESULTS_LEGEND} <a href="./">The full pairings</a></p>
    </dialog>
    <!-- /studies-menu -->"""


def game_header(board: int) -> str:
    """The Seven Tag Roster of a chess game: Event, Site, Date, Round, White, Black, Result.
    Here the round is the board, White asks the question and Black is the games."""
    s = STUDIES[board - 1]
    return f"""<!-- game-header -->
    <dl class="game-header wide" aria-label="The study as a game">
      <div><dt>Event</dt><dd>Chess studies</dd></div>
      <div><dt>Site</dt><dd>{s["site"]}</dd></div>
      <div><dt>Date</dt><dd>{s["date"]}</dd></div>
      <div><dt>Board</dt><dd>{board}, {s["group"].lower()}</dd></div>
      <div><dt>Result</dt><dd class="res">{s["result"]}</dd></div>
      <div class="white"><dt>White</dt><dd>{s["question"]}</dd></div>
      <div class="black"><dt>Black</dt><dd>{s["sample"]}</dd></div>
    </dl>
    <!-- /game-header -->"""


def pager(index: int) -> str:
    links = []
    if index > 0:
        s = STUDIES[index - 1]
        links.append(f'      <a rel="prev" href="{s["page"]}"><span>Previous board</span>{s["question"]}</a>')
    if index < len(STUDIES) - 1:
        s = STUDIES[index + 1]
        links.append(f'      <a rel="next" href="{s["page"]}"><span>Next board</span>{s["question"]}</a>')
    return "\n".join(["<!-- pager -->", '    <nav class="pager" aria-label="More studies">', *links,
                      "    </nav>", "    <!-- /pager -->"])


def pairings() -> str:
    """The home page: a tournament pairings sheet, one board per study."""
    bodies = []
    for group, rows in by_group():
        lines = [f'        <tbody>\n          <tr class="section"><th scope="rowgroup" colspan="6">{group}</th></tr>']
        for board, s in rows:
            lines.append(f"""          <tr>
            <td class="board-no">{board}</td>
            <th scope="row"><a href="{s["page"]}">{s["question"]}</a><span class="answer">{s["short"]}</span></th>
            <td class="res">{s["result"]}</td>
            <td class="black">{s["sample"]}</td>
            <td class="site">{s["site"]}</td>
            <td class="date">{s["date"]}</td>
          </tr>""")
        lines.append("        </tbody>")
        bodies.append("\n".join(lines))
    return f"""<!-- pairings -->
    <div class="wide">
      <table class="pairings big">
        <caption>Pairings, {len(STUDIES)} boards</caption>
        <thead><tr><th scope="col">Board</th><th scope="col">White, the question</th><th scope="col">Result</th><th scope="col">Black, the games</th><th scope="col">Site</th><th scope="col">Date</th></tr></thead>
{chr(10).join(bodies)}
      </table>
      <p class="legend-results">{RESULTS_LEGEND}</p>
    </div>
    <!-- /pairings -->"""


def puzzles() -> str:
    """The puzzle page: one question per board, and the reader's scoresheet in the margin."""
    heads = "".join(f'<th scope="col">{board}</th>' for board in range(1, len(STUDIES) + 1))
    cells = "".join(f'<td class="result empty" data-page="{s["page"]}"></td>' for s in STUDIES)
    items = []
    for board, s in enumerate(STUDIES, 1):
        buttons = "".join(f'<button type="button" data-guess="{i}">{c}</button>' for i, c in enumerate(s["choices"]))
        items.append(f"""      <li class="puzzle" data-page="{s["page"]}" data-correct="{s["correct"]}">
        <span class="board-no" aria-hidden="true">{board}</span>
        <div>
          <h2>{s["question"]}</h2>
          <p class="facts">Board {board}. {s["sample"]}, {s["site"]}, {s["date"]}.</p>
          <div class="guesses" role="group" aria-label="Your answer to board {board}">{buttons}</div>
          <div class="reveal" hidden>
            <p><strong class="verdict"></strong> {s["answer"]}</p>
            <p><a href="{s["page"]}">Read the study</a></p>
          </div>
        </div>
      </li>""")
    return f"""<!-- puzzles -->
    <div class="aside scoresheet puzzle-score" aria-label="Your scoresheet">
      <table>
        <caption>Your scoresheet, one column per board</caption>
        <thead><tr>{heads}</tr></thead>
        <tbody><tr>{cells}</tr></tbody>
      </table>
      <p class="verdict" aria-live="polite">You have <strong data-points>0</strong> of {len(STUDIES)} points.</p>
      <button type="button" class="pz-reset">Start again</button>
    </div>
    <ol class="puzzles">
{chr(10).join(items)}
    </ol>
    <!-- /puzzles -->"""


def put(page: str, name: str, block: str, where: str) -> str:
    """Replace a marked block, or insert it after `where` the first time."""
    if BLOCK[name].search(page):
        return BLOCK[name].sub(lambda _: block, page)
    if where not in page:
        raise SystemExit(f"no {name} markers and no place to put them")
    return page.replace(where, f"{where}\n    {block}", 1)


def main() -> None:
    pages = [("index.html", None), ("puzzle.html", "puzzle.html")] + [(s["page"], s["page"]) for s in STUDIES]
    for name, current in pages:
        path = SITE / name
        page = path.read_text(encoding="utf-8")
        page = put(page, "studies-menu", header(current), "</header>")
        study = next((i for i, s in enumerate(STUDIES) if s["page"] == name), None)
        if study is not None:
            page = put(page, "game-header", game_header(study + 1), '<main class="page">')
            page = put(page, "pager", pager(study), "<!-- pager-place -->")
        if name == "index.html":
            page = put(page, "pairings", pairings(), "<!-- pairings-place -->")
        if name == "puzzle.html":
            page = put(page, "puzzles", puzzles(), "<!-- puzzles-place -->")
        if SCRIPT not in page:
            page = page.replace('  <link rel="stylesheet" href="assets/css/site.css">',
                                f'  <link rel="stylesheet" href="assets/css/site.css">\n  {SCRIPT}', 1)
        path.write_text(page, encoding="utf-8")
        print(f"wrote {name}")


if __name__ == "__main__":
    main()
