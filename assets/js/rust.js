import { intervalChart, numbersTable, signed } from "./charts.js";

const data = await (await fetch("data/rust.json")).json();
const MEASURES = [["games 1 to 10", "Games 1 to 10"], ["games 11 to 50", "Games 11 to 50"], ["games 51 to 100", "Games 51 to 100"]];
const find = (sample, group, measure) =>
  data.strength.find((r) => r.sample === sample && r.group === group && r.measure === measure);
const points = (v) => Math.abs(Math.round(v));

// The return sheet: pick how long the break was, read the games that follow it.
const sheet = document.getElementById("return-sheet");
const cells = [...sheet.querySelectorAll("tbody td.result")];
const verdict = sheet.querySelector(".verdict");
const WORDS = {
  "30 days or more": "a month or more away",
  "30-89 days": "one to three months away",
  "90 days or more": "three months or more away",
};

function showBreak(group) {
  MEASURES.forEach(([measure, label], i) => {
    const d = find("second", group, measure).difference;
    cells[i].textContent = signed(d.est);
    cells[i].setAttribute("aria-label", `${label}: ${signed(d.est)} rating points`);
  });
  const first = find("second", group, "games 1 to 10");
  const d = first.difference;
  verdict.innerHTML = `After ${WORDS[group]}, the first ten games are played about <strong>${points(d.est)} rating points</strong> below players who took a night off (95% interval ${points(d.hi)} to ${points(d.lo)}). ${first.breaks.toLocaleString("en")} breaks.`;
}

sheet.addEventListener("change", (event) => showBreak(event.target.value));
showBreak(sheet.querySelector("input:checked").value);

// Both samples, breaks of 30 days or more.
const rows = [];
for (const [sample, heading] of [["second", "Second sample"], ["first", "First sample"]]) {
  const breaks = find(sample, "30 days or more", "games 1 to 10").breaks;
  rows.push({ heading: true, label: `${heading}, ${breaks.toLocaleString("en")} breaks` });
  for (const [measure, label] of MEASURES) {
    const r = find(sample, "30 days or more", measure);
    rows.push({
      label,
      title: `${heading}: ${label.toLowerCase()}`,
      est: r.difference.est,
      lo: r.difference.lo,
      hi: r.difference.hi,
      breaks: r.breaks,
      tip: `${r.breaks.toLocaleString("en")} breaks followed this far`,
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
  ariaLabel: "Strength after a break of 30 days or more, against players back from a night off, in rating points, for both samples",
  zeroLabel: "same as after a night off",
});
numbersTable(
  container,
  ["", "Rating points", "95% interval", "Breaks"],
  rows.filter((r) => !r.heading).map((r) => [
    r.title,
    signed(r.est, 1),
    `${signed(r.lo, 1)} to ${signed(r.hi, 1)}`,
    r.breaks.toLocaleString("en"),
  ]),
);
