import { intervalChart, lineChart, numbersTable, pct, signed } from "./charts.js";
import { CADENCE_NAMES, count, loadData, range, t } from "./text.js";

const data = await loadData("peaks");

// The climb sheet: pick a gain in 30 days, read how many such climbs luck alone makes.
const sheet = document.getElementById("climb-sheet");
const [seenCell, luckCell] = sheet.querySelectorAll("tbody td.result");
const verdict = sheet.querySelector(".verdict");

function showGain(gain) {
  const r = data.chance.find((c) => c.gain === Number(gain));
  seenCell.textContent = count(r.climbs);
  luckCell.textContent = pct(r.luck);
  const interval = pct(r.luck_lo) === pct(r.luck_hi)
    ? ""
    : ` (${t("95% interval", "intervalle à 95 % :")} ${range(pct(r.luck_lo), pct(r.luck_hi))})`;
  verdict.innerHTML = t(
    `A player whose strength never moves would make <strong>${pct(r.luck)}</strong> of the ${gain}-point climbs we see${interval}. With their slow trend counted too, at most ${pct(r.luck_trend)}.`,
    `Un joueur dont le niveau ne bouge jamais ferait <strong>${pct(r.luck)}</strong> des montées de ${gain} points observées${interval}. En comptant aussi sa tendance lente, ${pct(r.luck_trend)} au plus.`,
  );
}

sheet.addEventListener("change", (event) => showGain(event.target.value));
showGain(sheet.querySelector("input:checked").value);

// The rating around the top of a climb.
const dayLabel = (d) => (d === 0 ? t("The top", "Le sommet") : `${d < 0 ? "−" : "+"}${Math.abs(d)} ${t("days", "jours")}`);
const SERIES = [
  ["climbs", t("Climbers", "Joueurs en montée"), "var(--g4)"],
  ["controls", t("Similar players who did not climb", "Joueurs comparables sans montée"), "var(--g2)"],
  ["luck", t("Luck alone, simulated", "Hasard seul, simulé"), "#6b7187", true],
];
const path = document.getElementById("chart-path");
lineChart(path, {
  series: SERIES.map(([key, name, color, dash]) => ({
    name,
    color,
    dash,
    points: data.paths[key].map((p) => ({ ...p, label: dayLabel(p.x) })),
  })),
  xDomain: [-120, 90],
  xTicks: [-120, -90, -60, -30, 0, 30, 60, 90],
  xFormat: (d) => (d === 0 ? t("top", "sommet") : signed(d)),
  yMin: -50,
  yMax: 130,
  yTicks: [-40, 0, 40, 80, 120],
  format: (v, d = 0) => signed(v, d),
  step: t("five days", "période de cinq jours"),
  endLabels: false,
  ariaLabel: t("Rating against the usual level, from 120 days before the top of a climb to 90 days after, for climbers, similar players and simulated luck", "Classement par rapport au niveau habituel, de 120 jours avant le sommet d'une montée à 90 jours après, pour les joueurs en montée, des joueurs comparables et le hasard simulé"),
});
numbersTable(
  path,
  [t("Day", "Jour"), ...SERIES.map(([, name]) => name)],
  data.paths.climbs.map((p, i) => [
    dayLabel(p.x),
    ...SERIES.map(([key]) => signed(data.paths[key][i].y, 1)),
  ]),
);

// What is left one to three months later, by group.
const GROUPS = [
  [t("All climbs", "Toutes les montées"), "all", [["all", t("All climbs", "Toutes les montées")]]],
  [t("Height of the top above the usual level", "Hauteur du sommet au-dessus du niveau habituel"), "height", [["under 100", t("Under 100", "Moins de 100")], ["100-149", range(100, 149)], ["150 and more", t("150 and more", "150 et plus")]]],
  ["Cadence", "cadence", [["bullet", CADENCE_NAMES.bullet], ["blitz", CADENCE_NAMES.blitz], ["rapid", CADENCE_NAMES.rapid]]],
];
const rows = [];
for (const [heading, grouping, groups] of GROUPS) {
  if (grouping !== "all") rows.push({ heading: true, label: heading });
  for (const [group, label] of groups) {
    const r = data.followup.find((f) => f.grouping === grouping && f.group === group);
    rows.push({
      label,
      title: grouping === "all" ? label : `${heading}${t(":", " :")} ${label}`,
      est: r.excess.est,
      lo: r.excess.lo,
      hi: r.excess.hi,
      r,
      tip: `${t("Share of the height kept:", "Part de la hauteur gardée :")} ${r.kept ? pct(r.kept.est) : t("none", "aucune")}`,
    });
  }
}
const kept = document.getElementById("chart-kept");
intervalChart(kept, {
  rows,
  domain: [-50, 190],
  ticks: [-40, 0, 40, 80, 120, 160],
  format: (v, d = 0) => signed(v, d),
  unit: " points",
  ariaLabel: t("Rating 30 to 90 days after the top, climbers against similar players, in rating points, by height of the top and cadence", "Classement 30 à 90 jours après le sommet, joueurs en montée contre joueurs comparables, en points de classement, par hauteur du sommet et cadence"),
  zeroLabel: t("same as similar players", "comme les autres"),
});
numbersTable(
  kept,
  [
    "",
    t("Climbs", "Montées"),
    t("Height of the top", "Hauteur du sommet"),
    t("Difference after", "Écart ensuite"),
    t("95% interval", "Intervalle à 95 %"),
    t("Share kept", "Part gardée"),
  ],
  rows.filter((r) => !r.heading).map(({ title, r }) => [
    title,
    count(r.climbs),
    signed(r.height),
    signed(r.excess.est),
    range(signed(r.excess.lo), signed(r.excess.hi)),
    r.kept ? `${pct(r.kept.est)} (${range(pct(r.kept.lo), pct(r.kept.hi))})` : t("none", "aucune"),
  ]),
);
