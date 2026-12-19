import { intervalChart, numbersTable, signed } from "./charts.js";
import { count, loadData, range, t } from "./text.js";

const data = await loadData("rust");
const MEASURES = [["games 1 to 10", t("Games 1 to 10", "Parties 1 à 10")], ["games 11 to 50", t("Games 11 to 50", "Parties 11 à 50")], ["games 51 to 100", t("Games 51 to 100", "Parties 51 à 100")]];
const find = (sample, group, measure) =>
  data.strength.find((r) => r.sample === sample && r.group === group && r.measure === measure);
const points = (v) => Math.abs(Math.round(v));

// The return sheet: pick how long the break was, read the games that follow it.
const sheet = document.getElementById("return-sheet");
const cells = [...sheet.querySelectorAll("tbody td.result")];
const verdict = sheet.querySelector(".verdict");
const WORDS = {
  "30 days or more": t("a month or more away", "un mois d'absence ou plus"),
  "30-89 days": t("one to three months away", "un à trois mois d'absence"),
  "90 days or more": t("three months or more away", "trois mois d'absence ou plus"),
};

function showBreak(group) {
  MEASURES.forEach(([measure, label], i) => {
    const d = find("second", group, measure).difference;
    cells[i].textContent = signed(d.est);
    cells[i].setAttribute("aria-label", `${label}${t(":", " :")} ${signed(d.est)} ${t("rating points", "points de classement")}`);
  });
  const first = find("second", group, "games 1 to 10");
  const d = first.difference;
  const interval = range(points(d.hi), points(d.lo));
  verdict.innerHTML = t(
    `After ${WORDS[group]}, the first ten games are played about <strong>${points(d.est)} rating points</strong> below players who took a night off (95% interval ${interval}). ${count(first.breaks)} breaks.`,
    `Après ${WORDS[group]}, les dix premières parties se jouent environ <strong>${points(d.est)} points de classement</strong> en dessous de joueurs qui n'ont fait qu'une nuit de pause (intervalle à 95 % : ${interval}). ${count(first.breaks)} pauses.`,
  );
}

sheet.addEventListener("change", (event) => showBreak(event.target.value));
showBreak(sheet.querySelector("input:checked").value);

// Both samples, breaks of 30 days or more.
const rows = [];
for (const [sample, heading] of [["second", t("Second sample", "Deuxième échantillon")], ["first", t("First sample", "Premier échantillon")]]) {
  const breaks = find(sample, "30 days or more", "games 1 to 10").breaks;
  rows.push({ heading: true, label: `${heading}, ${count(breaks)} ${t("breaks", "pauses")}` });
  for (const [measure, label] of MEASURES) {
    const r = find(sample, "30 days or more", measure);
    rows.push({
      label,
      title: `${heading}${t(":", " :")} ${label.toLowerCase()}`,
      est: r.difference.est,
      lo: r.difference.lo,
      hi: r.difference.hi,
      breaks: r.breaks,
      tip: `${count(r.breaks)} ${t("breaks followed this far", "pauses suivies jusque-là")}`,
    });
  }
}

const container = document.getElementById("chart-return");
intervalChart(container, {
  rows,
  domain: [-50, 40],
  ticks: [-40, -20, 0, 20, 40],
  format: (v, d = 0) => signed(v, d),
  unit: " points",
  ariaLabel: t("Strength after a break of 30 days or more, against players back from a night off, in rating points, for both samples", "Niveau de jeu après une pause de 30 jours ou plus, comparé à des joueurs de retour d'une nuit de pause, en points de classement, pour les deux échantillons"),
  zeroLabel: t("same as after a night off", "comme après une nuit"),
});
numbersTable(
  container,
  ["", t("Rating points", "Points de classement"), t("95% interval", "Intervalle à 95 %"), t("Breaks", "Pauses")],
  rows.filter((r) => !r.heading).map((r) => [
    r.title,
    signed(r.est, 1),
    range(signed(r.lo, 1), signed(r.hi, 1)),
    count(r.breaks),
  ]),
);
