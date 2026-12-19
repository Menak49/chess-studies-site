import { intervalChart, numbersTable, signed } from "./charts.js";

const data = await (await fetch("data/tilt.json")).json();
const byTerm = (rows) => Object.fromEntries(rows.map((r) => [r.term, r]));
const points = (v) => `${signed(v)} points`;

// The scoresheet: pick how many losses in a row, read what the next game costs.
const sheet = document.getElementById("scoresheet");
const streak = byTerm(data.streak);
const cells = [...sheet.querySelectorAll("tbody td.result")];
const next = sheet.querySelector(".next .result");
const verdict = sheet.querySelector(".verdict");
const WORDS = { 1: "one loss", 2: "two losses in a row", "3+": "three or more losses in a row" };

function showStreak(term) {
  const losses = term === "3+" ? 3 : Number(term);
  cells.forEach((cell, i) => {
    const isLoss = i >= cells.length - losses;
    cell.textContent = isLoss ? "0" : "1";
    cell.classList.toggle("empty", !isLoss);
    cell.setAttribute("aria-label", isLoss ? "lost" : "won");
  });
  const r = streak[term];
  next.textContent = signed(r.points);
  next.setAttribute("aria-label", `${signed(r.points)} rating points`);
  verdict.innerHTML = `After ${WORDS[term]}, the next game goes about <strong>${Math.abs(Math.round(r.points))} rating points</strong> worse than a game after a win (95% interval ${Math.abs(Math.round(r.points_hi))} to ${Math.abs(Math.round(r.points_lo))}).`;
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
        title: `${heading}: ${label}`,
        est: r.points,
        lo: r.points_lo,
        hi: r.points_hi,
        score: r.estimate,
        tip: `Score minus expectation: ${signed(r.estimate, 3)}`,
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
    zeroLabel: "same as after a win",
  });
  numbersTable(
    container,
    ["", "Rating points", "95% interval", "Score minus expectation"],
    rows.filter((r) => !r.heading).map((r) => [
      r.label,
      signed(r.est, 1),
      `${signed(r.lo, 1)} to ${signed(r.hi, 1)}`,
      signed(r.score, 3),
    ]),
  );
}

chart(
  "chart-after-loss",
  rowsFrom([
    ["Every game", data.main, [["loss", "After a loss"]]],
    ["Losses in a row", data.streak, [["1", "1"], ["2", "2"], ["3+", "3 or more"]]],
    ["Cadence", data.cadence, [["bullet", "Bullet"], ["blitz", "Blitz"], ["rapid", "Rapid"]]],
    ["Rating", data.rating, [["400-999", "400 to 999"], ["1000-1599", "1000 to 1599"], ["1600-2199", "1600 to 2199"]]],
  ]),
  [-22, 4],
  [-20, -15, -10, -5, 0],
  "The game after a loss compared with the game after a win, in rating points, overall, by losing streak, cadence and rating",
);

chart(
  "chart-wait",
  rowsFrom([
    ["Inside a session, by the wait", data.gap, [
      ["<10 s", "Under 10 seconds"], ["10-30 s", "10 to 30 seconds"], ["30 s-2 min", "30 s to 2 minutes"],
      ["2-10 min", "2 to 10 minutes"], ["10-30 min", "10 to 30 minutes"],
    ]],
    ["After a break", data.persistence, [
      ["in session", "No break"], ["30 min-2 h", "30 minutes to 2 hours"], ["2-12 h", "2 to 12 hours"], ["12 h+", "12 hours or more"],
    ]],
  ]),
  [-22, 10],
  [-20, -10, 0, 10],
  "The game after a loss compared with the game after a win, in rating points, by the wait before it",
);

chart(
  "chart-thirds",
  rowsFrom([
    ["Players grouped on the other half of their games", data.thirds, [
      ["most", "Most affected third"], ["middle", "Middle third"], ["least", "Least affected third"],
    ]],
  ]),
  [-20, 4],
  [-20, -15, -10, -5, 0],
  "The game after a loss compared with the game after a win, in rating points, for players grouped by their tilt in the other half of their games",
);
