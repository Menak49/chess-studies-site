import { intervalChart, lineChart, numbersTable, pct, signed } from "./charts.js";

const data = await (await fetch("data/peaks.json")).json();

// The climb sheet: pick a gain in 30 days, read how many such climbs luck alone makes.
const sheet = document.getElementById("climb-sheet");
const [seenCell, luckCell] = sheet.querySelectorAll("tbody td.result");
const verdict = sheet.querySelector(".verdict");

function showGain(gain) {
  const r = data.chance.find((c) => c.gain === Number(gain));
  seenCell.textContent = r.climbs.toLocaleString("en");
  luckCell.textContent = pct(r.luck);
  const range = pct(r.luck_lo) === pct(r.luck_hi) ? "" : ` (95% interval ${pct(r.luck_lo)} to ${pct(r.luck_hi)})`;
  verdict.innerHTML = `A player whose strength never moves would make <strong>${pct(r.luck)}</strong> of the ${gain}-point climbs we see${range}. With their slow trend counted too, at most ${pct(r.luck_trend)}.`;
}

sheet.addEventListener("change", (event) => showGain(event.target.value));
showGain(sheet.querySelector("input:checked").value);

// The rating around the top of a climb.
const dayLabel = (d) => (d === 0 ? "The top" : `${d < 0 ? "−" : "+"}${Math.abs(d)} days`);
const SERIES = [
  ["climbs", "Climbers", "var(--g4)"],
  ["controls", "Similar players who did not climb", "var(--g2)"],
  ["luck", "Luck alone, simulated", "#6b7187", true],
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
  xFormat: (d) => (d === 0 ? "top" : signed(d)),
  yMin: -50,
  yMax: 130,
  yTicks: [-40, 0, 40, 80, 120],
  format: (v, d = 0) => signed(v, d),
  step: "five days",
  endLabels: false,
  ariaLabel: "Rating against the usual level, from 120 days before the top of a climb to 90 days after, for climbers, similar players and simulated luck",
});
numbersTable(
  path,
  ["Day", ...SERIES.map(([, name]) => name)],
  data.paths.climbs.map((p, i) => [
    dayLabel(p.x),
    ...SERIES.map(([key]) => signed(data.paths[key][i].y, 1)),
  ]),
);

// What is left one to three months later, by group.
const GROUPS = [
  ["All climbs", "all", [["all", "All climbs"]]],
  ["Height of the top above the usual level", "height", [["under 100", "Under 100"], ["100-149", "100 to 149"], ["150 and more", "150 and more"]]],
  ["Cadence", "cadence", [["bullet", "Bullet"], ["blitz", "Blitz"], ["rapid", "Rapid"]]],
];
const rows = [];
for (const [heading, grouping, groups] of GROUPS) {
  if (grouping !== "all") rows.push({ heading: true, label: heading });
  for (const [group, label] of groups) {
    const r = data.followup.find((f) => f.grouping === grouping && f.group === group);
    rows.push({
      label,
      title: grouping === "all" ? label : `${heading}: ${label}`,
      est: r.excess.est,
      lo: r.excess.lo,
      hi: r.excess.hi,
      r,
      tip: r.kept ? `Share of the height kept: ${pct(r.kept.est)}` : "Share of the height kept: none",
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
  ariaLabel: "Rating 30 to 90 days after the top, climbers against similar players, in rating points, by height of the top and cadence",
  zeroLabel: "same as similar players",
});
numbersTable(
  kept,
  ["", "Climbs", "Height of the top", "Difference after", "95% interval", "Share kept"],
  rows.filter((r) => !r.heading).map(({ title, r }) => [
    title,
    r.climbs.toLocaleString("en"),
    signed(r.height),
    signed(r.excess.est),
    `${signed(r.excess.lo)} to ${signed(r.excess.hi)}`,
    r.kept ? `${pct(r.kept.est)} (${pct(r.kept.lo)} to ${pct(r.kept.hi)})` : "none",
  ]),
);
