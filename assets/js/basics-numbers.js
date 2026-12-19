// How far luck goes between equal players, and one chart to learn to read.
import { intervalChart, numbersTable, pct, signed } from "./charts.js";
import { count, loadData, range, t } from "./text.js";

const sheet = document.getElementById("luck-sheet");
const cell = (name) => sheet.querySelector(`[data-cell="${name}"]`);
const verdict = sheet.querySelector(".verdict");

function show() {
  const games = Number(sheet.elements.games.value);
  // Equal players, no draws: the score spreads by 0.5 / sqrt(games), and 95%
  // of the time it stays within 1.96 times that.
  const margin = (1.96 * 0.5) / Math.sqrt(games);
  const high = 0.5 + margin;
  const points = 400 * Math.log10(high / (1 - high));
  const digits = games > 1000 ? 1 : 0;
  cell("low").textContent = pct(0.5 - margin, digits);
  cell("high").textContent = pct(high, digits);
  cell("points").textContent = `±${Math.round(points)}`;
  verdict.textContent = t(
    `Over ${count(games)} games, 95 times out of 100, the score falls between these two. Any difference smaller than that could be luck. Draws, left out here, would narrow it a little.`,
    `Sur ${count(games)} parties, 95 fois sur 100, le score tombe entre ces deux valeurs. Une différence plus petite peut n'être que de la chance. Les nulles, ignorées ici, resserreraient un peu la fourchette.`,
  );
}

sheet.addEventListener("change", show);
show();

// Two rows of the tilt study: one clear of zero, one across it.
const data = await loadData("tilt");
const rows = [
  ["in session", t("Straight after", "Tout de suite après")],
  ["2-12 h", t("After 2 to 12 hours", "Après 2 à 12 heures")],
].map(([term, label]) => {
  const r = data.persistence.find((row) => row.term === term);
  return { label, est: r.points, lo: r.points_lo, hi: r.points_hi };
});

const container = document.getElementById("chart-example");
intervalChart(container, {
  rows,
  domain: [-15, 10],
  ticks: [-15, -10, -5, 0, 5, 10],
  format: (v, d = 0) => signed(v, d),
  unit: " points",
  ariaLabel: t(
    "The game after a loss compared with the game after a win, in rating points, straight after and after 2 to 12 hours",
    "La partie après une défaite comparée à la partie après une victoire, en points de classement, tout de suite après et après 2 à 12 heures",
  ),
  zeroLabel: t("no difference", "aucune différence"),
});
numbersTable(
  container,
  ["", t("Rating points", "Points de classement"), t("95% interval", "Intervalle à 95 %")],
  rows.map((r) => [r.label, signed(r.est, 1), range(signed(r.lo, 1), signed(r.hi, 1))]),
);
