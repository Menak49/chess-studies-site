import { intervalChart, numbersTable, signed } from "./charts.js";

const data = await (await fetch("data/cheaters.json")).json();
const SITES = ["chess.com", "Lichess"];
const number = (v, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });

// The month's ledger: one column per site.
const LEDGER = [
  ["Rated games in July 2026", (m) => number(Math.round(m.games_per_player)), "soft"],
  ["Against an account banned since for cheating", (m) => `${number(m.flagged_games_per_player, 1)}<small>${number(m.share.est, 1)}% of games</small>`, ""],
  ["Rating points lost to them", (m) => signed(m.points_before.est, 1), "cost"],
  ["Given back by the site", (m) => `${Math.round(m.refunded.est)}%`, ""],
  ["Rating lower at any moment, by", (m) => number(m.deficit.est, 1), "cost"],
];
const ledger = document.querySelector("#ledger tbody");
for (const [label, value, kind] of LEDGER) {
  const tr = ledger.insertRow();
  const th = document.createElement("th");
  th.scope = "row";
  th.textContent = label;
  tr.append(th);
  for (const site of SITES) {
    const td = tr.insertCell();
    td.className = `result ${kind}`.trim();
    td.innerHTML = value(data.month[site]);
  }
}

const pctFormat = (v, d = 0) => `${v.toFixed(d)}%`;
const CADENCES = ["bullet", "blitz", "rapid"];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const byCadence = (site, cadence) => data.cadence.find((r) => r.site === site && r.cadence === cadence);

function chart(id, rows, options, headers, cells) {
  const container = document.getElementById(id);
  intervalChart(container, { rows, ...options });
  numbersTable(container, headers, rows.filter((r) => !r.heading).map((r) => [r.title, ...cells(r)]));
}

// How often: share of games against a future-banned account, by cadence.
const shareRows = [];
for (const site of SITES) {
  shareRows.push({ heading: true, label: site });
  for (const cadence of CADENCES) {
    const r = byCadence(site, cadence);
    shareRows.push({
      label: cap(cadence), title: `${site}, ${cadence}`, ...r.share, games: r.games,
      tip: `About one game in ${Math.round(100 / r.share.est)}`,
    });
  }
}
chart(
  "chart-share",
  shareRows,
  {
    domain: [0, 3.5], ticks: [0, 1, 2, 3], format: pctFormat, unit: "", color: "var(--g3)",
    ariaLabel: "Share of games against an account banned since for cheating, by site and cadence",
  },
  ["", "Share of games", "95% interval", "Games"],
  (r) => [pctFormat(r.est, 2), `${pctFormat(r.lo, 2)} to ${pctFormat(r.hi, 2)}`, number(r.games)],
);

// What they cost in each game: score against the Elo expectation.
const scoreRows = [];
for (const site of SITES) {
  scoreRows.push({ heading: true, label: site });
  for (const opponent of ["future banned", "everyone else"]) {
    const r = data.results.find((x) => x.site === site && x.opponent === opponent);
    scoreRows.push({
      label: opponent === "future banned" ? "Against future-banned accounts" : "Against everyone else",
      title: `${site}, ${opponent === "future banned" ? "against future-banned accounts" : "against everyone else"}`,
      est: r.est, lo: r.lo, hi: r.hi, games: r.games,
      tip: `Scored ${r.score}%, expected ${r.expected}%`,
    });
  }
  for (const cadence of CADENCES) {
    const r = byCadence(site, cadence);
    scoreRows.push({
      label: `${cap(cadence)}, against future-banned`,
      title: `${site}, ${cadence}, against future-banned accounts`,
      ...r.score, games: null,
    });
  }
}
chart(
  "chart-score",
  scoreRows,
  {
    domain: [-14, 4], ticks: [-12, -8, -4, 0, 4], format: (v, d = 0) => signed(v, d), unit: " points",
    ariaLabel: "Score minus the Elo expectation, in points of percentage, against future-banned accounts and everyone else",
    zeroLabel: "as the ratings predict",
  },
  ["", "Score minus expectation, points of percentage", "95% interval"],
  (r) => [signed(r.est, 1), `${signed(r.lo, 1)} to ${signed(r.hi, 1)}`],
);

// chess.com refunds by the time from the last game to the ban.
const LAG = { "0-7 days": "Within a week", "7-30 days": "7 to 30 days", "30-90 days": "30 to 90 days", "90+ days": "More than 90 days" };
const lagRows = data.lag.map((r) => ({
  label: LAG[r.lag], title: `Ban ${LAG[r.lag].toLowerCase()} after the last game`, est: r.est, lo: r.lo, hi: r.hi,
  losses: r.losses, tip: `${r.losses} losses`,
}));
chart(
  "chart-lag",
  lagRows,
  {
    domain: [0, 60], ticks: [0, 20, 40, 60], format: pctFormat, unit: "", color: "var(--g3)",
    ariaLabel: "Share of the points lost to a cheater that chess.com gave back, by time from the last game to the ban",
  },
  ["", "Points given back", "95% interval", "Losses"],
  (r) => [pctFormat(r.est), `${pctFormat(r.lo)} to ${pctFormat(r.hi)}`, number(r.losses)],
);
