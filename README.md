# Chess studies, the site

A static site that presents the results of
[chess-studies](https://github.com/Menak49/chess-studies) to players who will
not read the full reports. Two studies so far: opening traps
(`opening-traps.html`) and tilt (`tilt.html`).

## View it locally

The pages load their data with `fetch`, so they need a server, not `file://`:

```bash
python -m http.server 8000
```

then open <http://localhost:8000>.

## Where the numbers come from

The site computes nothing. `tools/build_data.py` reads the tables each study
tracks in chess-studies (`studies/<name>/reports/tables/`) and writes
`data/traps.json` and `data/tilt.json`, which the pages load. After a study's
tables change:

```bash
python tools/build_data.py --source ../chess-studies
```

It needs `python-chess`, only to turn the trap lines into board positions. It
stops if a board line no longer matches the study's own trap definition.

The text of each page is written by hand from the study's report. When a
report changes, its page has to be reread.

## Layout

| Path | What it is |
|---|---|
| `index.html`, `opening-traps.html`, `tilt.html` | The pages |
| `assets/css/site.css` | The only stylesheet |
| `assets/js/board.js` | The chess diagram and the move stepper |
| `assets/js/charts.js` | Line, interval and before/after charts, with tooltips and tables |
| `assets/js/traps.js`, `tilt.js`, `home.js` | What each page draws |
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
