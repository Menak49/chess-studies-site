# Chess studies, the site

A static site that presents the results of
[chess-studies](https://github.com/Menak49/chess-studies) to players who will
not read the full reports. The home page lists the studies as a tournament's
pairings, one board per study; `puzzle.html` asks the reader to guess each
answer first. `basics.html` and the `basics-*.html` pages explain what the studies take
for granted: ratings, the two sites, reading a game, reading the numbers, how the
studies were made. One
page per study:

| Page | Study in chess-studies |
|---|---|
| `opening-traps.html` | trap-immunity |
| `tilt.html` | tilt |
| `rust.html` | rust |
| `rating-peaks.html` | rating-peaks |
| `rating-gaps.html` | calibration |
| `cheaters.html` | cheaters |
| `rating-inflation.html` | rating-inflation |
| `rating-drift.html` | elo-drift |

## View it locally

The pages load their data with `fetch`, so they need a server, not `file://`:

```bash
python -m http.server 8000
```

then open <http://localhost:8000>.

## Where the numbers come from

The site computes nothing. `tools/build_data.py` reads the tables each study
tracks in chess-studies (`studies/<name>/reports/tables/`) and writes
one file per study in `data/`, which the pages load. After a study's
tables change:

```bash
python tools/build_data.py --source ../chess-studies
```

It needs `python-chess`, only to turn the trap lines into board positions. It
stops if a board line no longer matches the study's own trap definition.

The text of each page is written by hand from the study's report. When a
report changes, its page has to be reread.

## Two languages

English pages are at the root, French ones in `fr/`, with the same file names.
Styles, scripts and data are shared.

- `assets/js/language.js` sends a reader whose browser is in French from an
  English page to the French one. The link in the header changes language, and
  that choice is kept in the browser and comes first.
- Page text is written by hand in both files: a change to `tilt.html` has to be
  made in `fr/tilt.html` too.
- Words written by a script are side by side in it: `t("Games", "Parties")`.
- `tools/nav.py` holds the menus and the list of studies in both languages. Its
  `ADDRESS` is the address of the published site, for search engines.

## Adding a study

The list of studies lives in `tools/nav.py` only: question, section, result,
answer, sample, site, date and objection. Its puzzle is in `PUZZLES`, in the same
file. Write the page
and its French version in `fr/`, add its entry with the French texts under `fr`,
then run

```bash
python tools/nav.py
```

It writes, between marker comments, the header and its pairings dialog on
every page, the pairings on the home page, the game header and the
previous/next links on each study, and the questions on the puzzle page.

The basics work the same way, from the `GUIDES` list: `studies` says which
studies a page helps to read, and those studies link to it.

## Layout

| Path | What it is |
|---|---|
| `*.html` | The pages, in English |
| `fr/*.html` | The pages, in French |
| `assets/css/site.css` | The only stylesheet |
| `assets/js/board.js` | The chess diagram and the move stepper |
| `assets/js/charts.js` | Line, interval and before/after charts, with tooltips and tables |
| `assets/js/language.js` | Picks the language of the reader |
| `assets/js/text.js` | Words and numbers in the language of the page |
| `assets/js/menu.js` | The pairings dialog and its search |
| `assets/js/puzzle.js` | The puzzle and the reader's scoresheet, kept in the browser |
| `assets/js/<page>.js` | What each page draws |
| `tools/nav.py` | The list of studies, written into every page |
| `data/` | Built by `tools/build_data.py`, committed so the site needs nothing else |
| `DESIGN.md` | The design choices, to keep new pages consistent |

No build step and no dependency: plain HTML, CSS and JavaScript modules. Fonts
come from Google Fonts.

## Publishing

GitHub Pages serves a public repository for free: Settings, Pages, deploy from
the `main` branch, root folder. `.nojekyll` keeps GitHub from processing the
files.

## License

The code is under the [MIT License](LICENSE). The text and figures are under
[Creative Commons Attribution 4.0](LICENSE-CC-BY-4.0), like the reports they
come from: credit Thibault Delaby and link to
https://github.com/Menak49/chess-studies.
