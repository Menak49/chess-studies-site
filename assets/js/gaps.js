import { intervalChart, lineChart, numbersTable, signed } from "./charts.js";

const data = await (await fetch("data/gaps.json")).json();
const SITES = [["lichess", "Lichess"], ["chesscom", "chess.com"]];
const CADENCES = [["bullet", "Bullet", "var(--g1)"], ["blitz", "Blitz", "var(--g2)"], ["rapid", "Rapid", "var(--g4)"]];
const GAPS = ["1-49", "50-99", "100-149", "150-199", "200-299", "300-399", "400-599", "600 and more"];
const gapWords = (g) => (g === "600 and more" ? "600 points or more" : `${g.replace("-", " to ")} points`);
const curve = (site, cadence, gap) => data.curve.find((r) => r.site === site && r.cadence === cadence && r.gap === gap);
const score = (v) => (v * 100).toFixed(1);

// The gap sheet: pick a rating gap, read what the favourite should score and scores, in blitz.
const sheet = document.getElementById("gap-sheet");
const cells = {
  expected: [...sheet.querySelectorAll('tr[data-row="expected"] td')],
  observed: [...sheet.querySelectorAll('tr[data-row="observed"] td')],
  short: [...sheet.querySelectorAll('tr[data-row="short"] td')],
};
const verdict = sheet.querySelector(".verdict");

function showGap(gap) {
  const rows = SITES.map(([site]) => curve(site, "blitz", gap));
  rows.forEach((r, i) => {
    cells.expected[i].textContent = score(r.expected);
    cells.observed[i].textContent = score(r.observed);
    cells.short[i].textContent = signed((r.observed - r.expected) * 100, 1);
  });
  const [lichess, chesscom] = rows;
  verdict.innerHTML = `In blitz, players ${gapWords(gap)} apart score as the formula expects of players <strong>${lichess.gap_as_scored}</strong> points apart on Lichess and <strong>${chesscom.gap_as_scored}</strong> on chess.com.`;
}

sheet.addEventListener("change", (event) => showGap(event.target.value));
showGap(sheet.querySelector("input:checked").value);

// Toggle buttons that redraw one chart.
function toggle(container, options, draw) {
  const bar = document.createElement("div");
  bar.className = "toggle";
  bar.setAttribute("role", "group");
  bar.setAttribute("aria-label", options.label);
  const target = document.createElement("div");
  const buttons = options.values.map(([value, text], i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-pressed", String(i === options.initial));
    button.addEventListener("click", () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      target.replaceChildren();
      draw(target, value);
    });
    bar.append(button);
    return button;
  });
  container.append(bar, target);
  draw(target, options.values[options.initial][0]);
}

// The favourite's surplus by gap, one cadence at a time.
toggle(document.getElementById("chart-curve"), {
  label: "Cadence", values: CADENCES.map(([v, t]) => [v, t]), initial: 1,
}, (target, cadence) => {
  const rows = [];
  for (const [site, name] of SITES) {
    rows.push({ heading: true, label: name });
    for (const gap of GAPS) {
      const r = curve(site, cadence, gap);
      rows.push({
        label: gap.replace("600 and more", "600 or more"),
        title: `${name}, ${cadence}, gap of ${gapWords(gap)}`,
        ...r.surplus,
        r,
        tip: `Predicted ${score(r.expected)}%, scored ${score(r.observed)}%`,
      });
    }
  }
  intervalChart(target, {
    rows,
    domain: [-20, 2],
    ticks: [-20, -15, -10, -5, 0],
    format: (v, d = 0) => signed(v, d),
    unit: " per 100 games",
    ariaLabel: `The favourite's score minus the predicted score, per 100 games, by rating gap, ${cadence}`,
    zeroLabel: "as the formula predicts",
  });
  numbersTable(
    target,
    ["", "Games", "Predicted", "Scored", "Difference per 100 games", "95% interval"],
    rows.filter((r) => !r.heading).map(({ title, r }) => [
      title, r.games.toLocaleString("en"), `${score(r.expected)}%`, `${score(r.observed)}%`,
      signed(r.surplus.est, 1), `${signed(r.surplus.lo, 1)} to ${signed(r.surplus.hi, 1)}`,
    ]),
  );
});

// What a rating point is worth, year by year, one site at a time.
toggle(document.getElementById("chart-years"), {
  label: "Site", values: SITES, initial: 0,
}, (target, site) => {
  const series = CADENCES.map(([cadence, name, color]) => ({
    name,
    color,
    points: data.fits
      .filter((f) => f.grouping === "year" && f.site === site && f.cadence === cadence)
      .map((f) => ({ x: Number(f.group), y: f.b.est, lo: f.b.lo, hi: f.b.hi, label: f.group })),
  })).filter((s) => s.points.length);
  lineChart(target, {
    series,
    xDomain: [2014, 2026],
    yMin: 0.3,
    yMax: 1.2,
    yTicks: [0.4, 0.6, 0.8, 1.0, 1.2],
    format: (v) => v.toFixed(2),
    step: "year",
    missing: "no rapid pool",
    ariaLabel: `What a rating point is worth against the formula, year by year, on ${site === "lichess" ? "Lichess" : "chess.com"}, by cadence`,
  });
  const years = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort();
  numbersTable(
    target,
    ["Year", ...series.map((s) => s.name)],
    years.map((year) => [
      String(year),
      ...series.map((s) => {
        const p = s.points.find((q) => q.x === year);
        return p ? `${p.y.toFixed(2)} (${p.lo.toFixed(2)} to ${p.hi.toFixed(2)})` : "no rapid pool";
      }),
    ]),
  );
});
