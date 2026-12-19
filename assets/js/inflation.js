import { lineChart, numbersTable, signed } from "./charts.js";
import { CADENCE_NAMES, count, fixed, french, loadData, percent, t } from "./text.js";

const data = await loadData("points");
const CADENCES = [
  ["bullet", CADENCE_NAMES.bullet, "var(--g1)"],
  ["blitz", CADENCE_NAMES.blitz, "var(--g2)"],
  ["rapid", CADENCE_NAMES.rapid, "var(--g4)"],
];
const MONTHS = french
  ? ["janv.", "févr.", "mars", "avril", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]
  : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthLabel = (m) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const added = (ratio, d = 1) => {
  const v = (ratio - 1) * 100;
  return Math.abs(v) < 0.05 ? percent(0) : percent(signed(v, d));
};

// The win sheet: one win against an equal opponent, in a chosen year and cadence.
const sheet = document.getElementById("win-sheet");
const cells = {
  lichess: [...sheet.querySelectorAll('tr[data-site="lichess"] td')],
  chesscom: [...sheet.querySelectorAll('tr[data-site="chesscom"] td')],
};
const yearInput = sheet.querySelector('input[type="range"]');
const yearOut = sheet.querySelector("output");
const verdict = sheet.querySelector(".verdict");

function showWin() {
  const cadence = sheet.querySelector('input[name="cadence"]:checked').value;
  const year = Number(yearInput.value);
  yearOut.textContent = year;
  const lichess = data.yearly.find((r) => r.year === year && r.cadence === cadence);
  const chesscom = data.chesscom_k.find((r) => r.year === year && r.cadence === cadence);
  if (lichess) {
    cells.lichess[0].textContent = signed(lichess.win, 1);
    cells.lichess[1].textContent = signed(-lichess.win / lichess.ratio, 1);
  } else {
    cells.lichess.forEach((td) => { td.textContent = t("none", "aucun"); });
  }
  cells.chesscom[0].textContent = signed(chesscom.k / 2, 1);
  cells.chesscom[1].textContent = signed(-chesscom.k / 2, 1);
  verdict.innerHTML = lichess
    ? t(
      `In ${year}, a Lichess ${cadence} win between settled players of equal rating brought <strong>${fixed(lichess.win, 1)} points</strong>. The regulator added <strong>${added(lichess.ratio)}</strong> to the winner's gain.`,
      `En ${year}, sur Lichess en ${CADENCE_NAMES[cadence].toLowerCase()}, une victoire entre joueurs établis de même classement rapportait <strong>${fixed(lichess.win, 1)} points</strong>. Effet du régulateur sur le gain du vainqueur : <strong>${added(lichess.ratio)}</strong>.`,
    )
    : t("Lichess had no rapid rating before 2018.", "Lichess n'avait pas de classement rapide avant 2018.");
}

sheet.addEventListener("input", showWin);
showWin();

// The Lichess regulator, month by month.
const regulator = document.getElementById("chart-regulator");
const series = CADENCES.map(([cadence, name, color]) => ({
  name,
  color,
  points: data.regulator[cadence].map((p) => ({ ...p, label: monthLabel(p.month) })),
}));
lineChart(regulator, {
  series,
  xDomain: [2014, 2027],
  xTicks: [2014, 2016, 2018, 2020, 2022, 2024, 2026],
  yMin: 0.99,
  yMax: 1.09,
  yTicks: [1.0, 1.02, 1.04, 1.06, 1.08],
  format: (v, d = 0) => added(v, d),
  step: t("month", "mois"),
  missing: t("no rapid pool", "pas de classement rapide"),
  events: [
    { x: 2016 + 6.5 / 12, label: t("First regulator removed", "Premier régulateur retiré") },
    { x: 2025 + 3.5 / 12, label: t("Factors written in the code", "Facteurs écrits dans le code"), anchor: "end" },
  ],
  ariaLabel: t("What Lichess adds to the winner's gain between settled players of equal rating, month by month from 2014 to 2026, by cadence", "Ce que Lichess ajoute au gain du vainqueur entre joueurs établis de même classement, mois par mois de 2014 à 2026, par cadence"),
});
const months = data.regulator.blitz.map((p) => p.month);
numbersTable(
  regulator,
  [t("Month", "Mois"), ...CADENCES.map(([, name]) => name)],
  months.map((m) => [
    monthLabel(m),
    ...CADENCES.map(([cadence]) => {
      const p = data.regulator[cadence].find((q) => q.month === m);
      return p ? added(p.y, 1) : t("no rapid pool", "pas de classement rapide");
    }),
  ]),
);

// Where chess.com newcomers start.
const starts = document.getElementById("chart-newcomers");
const newcomerSeries = CADENCES.map(([cadence, name, color]) => ({
  name,
  color,
  points: data.newcomers
    .filter((r) => r.cadence === cadence)
    .map((r) => ({ x: r.year, y: r.median, lo: null, hi: null, label: `${t("Joined in", "Inscrits en")} ${r.year}`, accounts: r.accounts })),
}));
lineChart(starts, {
  series: newcomerSeries,
  xDomain: [2014, 2026],
  yMin: 500,
  yMax: 1300,
  yTicks: [600, 800, 1000, 1200],
  format: (v) => count(Math.round(v)),
  step: t("year", "année"),
  ariaLabel: t("Median rating of a chess.com newcomer's first opponent, by year joined and cadence", "Classement médian du premier adversaire d'un nouveau joueur de chess.com, par année d'inscription et cadence"),
});
numbersTable(
  starts,
  [t("Joined in", "Inscrits en"), ...CADENCES.map(([, name]) => name)],
  [...new Set(data.newcomers.map((r) => r.year))].sort().map((year) => [
    String(year),
    ...newcomerSeries.map((s) => {
      const q = s.points.find((p) => p.x === year);
      return q ? `${Math.round(q.y)} (${q.accounts} ${t("accounts", "comptes")})` : t("none", "aucun");
    }),
  ]),
);
