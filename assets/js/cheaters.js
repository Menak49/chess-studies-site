import { intervalChart, numbersTable, signed } from "./charts.js";
import { CADENCE_NAMES, count, fixed, loadData, percent, range, t } from "./text.js";

const data = await loadData("cheaters");
const SITES = ["chess.com", "Lichess"];

// The month's ledger: one column per site.
const LEDGER = [
  [t("Rated games in July 2026", "Parties classées en juillet 2026"), (m) => count(Math.round(m.games_per_player)), "soft"],
  [t("Against an account banned since for cheating", "Contre un compte banni depuis pour triche"), (m) => `${count(m.flagged_games_per_player, 1)}<small>${percent(count(m.share.est, 1))} ${t("of games", "des parties")}</small>`, ""],
  [t("Rating points lost to them", "Points de classement perdus contre eux"), (m) => signed(m.points_before.est, 1), "cost"],
  [t("Given back by the site", "Rendus par le site"), (m) => percent(Math.round(m.refunded.est)), ""],
  [t("Rating lower at any moment, by", "Classement plus bas à tout moment, de"), (m) => count(m.deficit.est, 1), "cost"],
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

const pctFormat = (v, d = 0) => percent(fixed(v, d));
const CADENCES = ["bullet", "blitz", "rapid"];
const lower = (cadence) => CADENCE_NAMES[cadence].toLowerCase();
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
      label: CADENCE_NAMES[cadence], title: `${site}, ${lower(cadence)}`, ...r.share, games: r.games,
      tip: `${t("About one game in", "Environ une partie sur")} ${Math.round(100 / r.share.est)}`,
    });
  }
}
chart(
  "chart-share",
  shareRows,
  {
    domain: [0, 3.5], ticks: [0, 1, 2, 3], format: pctFormat, unit: "", color: "var(--g3)",
    ariaLabel: t("Share of games against an account banned since for cheating, by site and cadence", "Part des parties contre un compte banni depuis pour triche, par site et cadence"),
  },
  ["", t("Share of games", "Part des parties"), t("95% interval", "Intervalle à 95 %"), t("Games", "Parties")],
  (r) => [pctFormat(r.est, 2), range(pctFormat(r.lo, 2), pctFormat(r.hi, 2)), count(r.games)],
);

// What they cost in each game: score against the Elo expectation.
const scoreRows = [];
for (const site of SITES) {
  scoreRows.push({ heading: true, label: site });
  for (const opponent of ["future banned", "everyone else"]) {
    const r = data.results.find((x) => x.site === site && x.opponent === opponent);
    scoreRows.push({
      label: opponent === "future banned" ? t("Against future-banned accounts", "Contre de futurs bannis") : t("Against everyone else", "Contre tous les autres"),
      title: `${site}, ${opponent === "future banned" ? t("against future-banned accounts", "contre de futurs bannis") : t("against everyone else", "contre tous les autres")}`,
      est: r.est, lo: r.lo, hi: r.hi, games: r.games,
      tip: `${t("Scored", "Marqué :")} ${percent(fixed(r.score, 1))}, ${t("expected", "attendu :")} ${percent(fixed(r.expected, 1))}`,
    });
  }
  for (const cadence of CADENCES) {
    const r = byCadence(site, cadence);
    scoreRows.push({
      label: `${CADENCE_NAMES[cadence]}, ${t("against future-banned", "futurs bannis")}`,
      title: `${site}, ${lower(cadence)}, ${t("against future-banned accounts", "contre de futurs bannis")}`,
      ...r.score, games: null,
    });
  }
}
chart(
  "chart-score",
  scoreRows,
  {
    domain: [-14, 4], ticks: [-12, -8, -4, 0, 4], format: (v, d = 0) => signed(v, d), unit: " points",
    ariaLabel: t("Score minus the Elo expectation, in points of percentage, against future-banned accounts and everyone else", "Score moins score attendu selon l'Elo, en points de pourcentage, contre de futurs bannis et contre tous les autres"),
    zeroLabel: t("as the ratings predict", "selon les classements"),
  },
  ["", t("Score minus expectation, points of percentage", "Score moins score attendu, points de pourcentage"), t("95% interval", "Intervalle à 95 %")],
  (r) => [signed(r.est, 1), range(signed(r.lo, 1), signed(r.hi, 1))],
);

// chess.com refunds by the time from the last game to the ban.
const LAG = {
  "0-7 days": t("Within a week", "Moins d'une semaine"),
  "7-30 days": t("7 to 30 days", "7 à 30 jours"),
  "30-90 days": t("30 to 90 days", "30 à 90 jours"),
  "90+ days": t("More than 90 days", "Plus de 90 jours"),
};
const lagRows = data.lag.map((r) => ({
  label: LAG[r.lag], title: t(`Ban ${LAG[r.lag].toLowerCase()} after the last game`, `Bannissement ${LAG[r.lag].toLowerCase()} après la dernière partie`), est: r.est, lo: r.lo, hi: r.hi,
  losses: r.losses, tip: `${r.losses} ${t("losses", "défaites")}`,
}));
chart(
  "chart-lag",
  lagRows,
  {
    domain: [0, 60], ticks: [0, 20, 40, 60], format: pctFormat, unit: "", color: "var(--g3)",
    ariaLabel: t("Share of the points lost to a cheater that chess.com gave back, by time from the last game to the ban", "Part des points perdus contre un tricheur que chess.com a rendus, selon le délai entre la dernière partie et le bannissement"),
  },
  ["", t("Points given back", "Points rendus"), t("95% interval", "Intervalle à 95 %"), t("Losses", "Défaites")],
  (r) => [pctFormat(r.est), range(pctFormat(r.lo), pctFormat(r.hi)), count(r.losses)],
);
