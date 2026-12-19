import { intervalChart, numbersTable, signed } from "./charts.js";
import { CADENCE_NAMES, loadData, range, t } from "./text.js";

const data = await loadData("tilt");
const byTerm = (rows) => Object.fromEntries(rows.map((r) => [r.term, r]));
const points = (v) => `${signed(v)} points`;

// The scoresheet: pick how many losses in a row, read what the next game costs.
const sheet = document.getElementById("scoresheet");
const streak = byTerm(data.streak);
const cells = [...sheet.querySelectorAll("tbody td.result")];
const next = sheet.querySelector(".next .result");
const verdict = sheet.querySelector(".verdict");
const WORDS = {
  1: t("one loss", "une défaite"),
  2: t("two losses in a row", "deux défaites de suite"),
  "3+": t("three or more losses in a row", "trois défaites de suite ou plus"),
};

function showStreak(term) {
  const losses = term === "3+" ? 3 : Number(term);
  cells.forEach((cell, i) => {
    const isLoss = i >= cells.length - losses;
    cell.textContent = isLoss ? "0" : "1";
    cell.classList.toggle("empty", !isLoss);
    cell.setAttribute("aria-label", isLoss ? t("lost", "perdue") : t("won", "gagnée"));
  });
  const r = streak[term];
  next.textContent = signed(r.points);
  next.setAttribute("aria-label", `${signed(r.points)} ${t("rating points", "points de classement")}`);
  const size = (v) => Math.abs(Math.round(v));
  const interval = range(size(r.points_hi), size(r.points_lo));
  verdict.innerHTML = t(
    `After ${WORDS[term]}, the next game goes about <strong>${size(r.points)} rating points</strong> worse than a game after a win (95% interval ${interval}).`,
    `Après ${WORDS[term]}, la partie suivante se joue environ <strong>${size(r.points)} points de classement</strong> en dessous d'une partie après une victoire (intervalle à 95 % : ${interval}).`,
  );
}

sheet.addEventListener("change", (event) => showStreak(event.target.value));
showStreak(sheet.querySelector("input:checked").value);

// Charts, in rating points. Each row compares the game after a loss with the game after a win.
function rowsFrom(groups) {
  const rows = [];
  for (const [heading, source, labels] of groups) {
    rows.push({ heading: true, label: heading });
    const terms = byTerm(source);
    for (const [term, label] of labels) {
      const r = terms[term];
      rows.push({
        label,
        title: `${heading}${t(":", " :")} ${label}`,
        est: r.points,
        lo: r.points_lo,
        hi: r.points_hi,
        score: r.estimate,
        tip: `${t("Score minus expectation:", "Score moins score attendu :")} ${signed(r.estimate, 3)}`,
      });
    }
  }
  return rows;
}

function chart(id, rows, domain, ticks, ariaLabel) {
  const container = document.getElementById(id);
  intervalChart(container, {
    rows,
    domain,
    ticks,
    format: (v, d = 0) => signed(v, d),
    unit: " points",
    ariaLabel,
    zeroLabel: t("same as after a win", "comme après une victoire"),
  });
  numbersTable(
    container,
    ["", t("Rating points", "Points de classement"), t("95% interval", "Intervalle à 95 %"), t("Score minus expectation", "Score moins score attendu")],
    rows.filter((r) => !r.heading).map((r) => [
      r.label,
      signed(r.est, 1),
      range(signed(r.lo, 1), signed(r.hi, 1)),
      signed(r.score, 3),
    ]),
  );
}

chart(
  "chart-after-loss",
  rowsFrom([
    [t("Every game", "Toutes les parties"), data.main, [["loss", t("After a loss", "Après une défaite")]]],
    [t("Losses in a row", "Défaites de suite"), data.streak, [["1", "1"], ["2", "2"], ["3+", t("3 or more", "3 ou plus")]]],
    ["Cadence", data.cadence, [["bullet", CADENCE_NAMES.bullet], ["blitz", CADENCE_NAMES.blitz], ["rapid", CADENCE_NAMES.rapid]]],
    [t("Rating", "Classement"), data.rating, [["400-999", range(400, 999)], ["1000-1599", range(1000, 1599)], ["1600-2199", range(1600, 2199)]]],
  ]),
  [-22, 4],
  [-20, -15, -10, -5, 0],
  t("The game after a loss compared with the game after a win, in rating points, overall, by losing streak, cadence and rating", "La partie après une défaite comparée à la partie après une victoire, en points de classement : au total, par série de défaites, cadence et classement"),
);

chart(
  "chart-wait",
  rowsFrom([
    [t("Inside a session, by the wait", "Dans une session, selon l'attente"), data.gap, [
      ["<10 s", t("Under 10 seconds", "Moins de 10 secondes")], ["10-30 s", t("10 to 30 seconds", "10 à 30 secondes")], ["30 s-2 min", t("30 s to 2 minutes", "30 s à 2 minutes")],
      ["2-10 min", t("2 to 10 minutes", "2 à 10 minutes")], ["10-30 min", t("10 to 30 minutes", "10 à 30 minutes")],
    ]],
    [t("After a break", "Après une pause"), data.persistence, [
      ["in session", t("No break", "Pas de pause")], ["30 min-2 h", t("30 minutes to 2 hours", "30 minutes à 2 heures")], ["2-12 h", t("2 to 12 hours", "2 à 12 heures")], ["12 h+", t("12 hours or more", "12 heures ou plus")],
    ]],
  ]),
  [-22, 10],
  [-20, -10, 0, 10],
  t("The game after a loss compared with the game after a win, in rating points, by the wait before it", "La partie après une défaite comparée à la partie après une victoire, en points de classement, selon l'attente avant de jouer"),
);

chart(
  "chart-thirds",
  rowsFrom([
    [t("Players grouped on the other half of their games", "Joueurs groupés selon l'autre moitié de leurs parties"), data.thirds, [
      ["most", t("Most affected third", "Tiers le plus touché")], ["middle", t("Middle third", "Tiers du milieu")], ["least", t("Least affected third", "Tiers le moins touché")],
    ]],
  ]),
  [-20, 4],
  [-20, -15, -10, -5, 0],
  t("The game after a loss compared with the game after a win, in rating points, for players grouped by their tilt in the other half of their games", "La partie après une défaite comparée à la partie après une victoire, en points de classement, pour des joueurs groupés selon leur tilt dans l'autre moitié de leurs parties"),
);
