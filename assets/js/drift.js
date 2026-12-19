import { intervalChart, lineChart, numbersTable, signed } from "./charts.js";

const data = await (await fetch("data/drift.json")).json();
const POOLS = ["chess.com blitz", "chess.com rapid", "Lichess blitz", "Lichess rapid"];
const round5 = (v) => Math.round(v / 5) * 5;
const fmt = (v) => round5(v).toLocaleString("en");

// The converter: a rating in one pool, its equivalent in the three others, in 2026.
const form = document.getElementById("converter");
const fromSelect = form.querySelector("select");
const ratingInput = form.querySelector('input[type="number"]');
const body = form.querySelector("tbody");
const note = form.querySelector(".verdict");

function convert(from, to, rating) {
  const rows = data.conversion.filter((r) => r.from === from && r.to === to).sort((a, b) => a.rating - b.rating);
  let i = rows.findIndex((r) => r.rating >= rating);
  if (i <= 0) i = 1;
  const [a, b] = [rows[i - 1], rows[i]];
  const t = (rating - a.rating) / (b.rating - a.rating);
  const near = t < 0.5 ? a : b;
  const ends = t === 0 ? [a] : t === 1 ? [b] : [a, b];
  const mix = (key) => a[key] + t * (b[key] - a[key]);
  return {
    est: mix("est"), lo: mix("lo"), hi: mix("hi"),
    outside: ends.some((r) => r.outside),
    extrapolated: ends.some((r) => r.extrapolated),
    people: near.people,
    source: near.source,
  };
}

function showConversion() {
  const from = fromSelect.value;
  let rating = Number(ratingInput.value);
  if (!Number.isFinite(rating)) return;
  const clamped = Math.min(2200, Math.max(800, rating));
  body.replaceChildren();
  for (const to of POOLS.filter((p) => p !== from)) {
    const c = convert(from, to, clamped);
    const tr = body.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = to;
    const td = tr.insertCell();
    td.className = "result";
    tr.prepend(th);
    if (c.outside) {
      td.classList.add("soft");
      td.innerHTML = `none<span class="flag">outside 500 to 2800, where nothing was fitted</span>`;
    } else {
      td.innerHTML = `${fmt(c.est)}<span class="flag">${fmt(c.lo)} to ${fmt(c.hi)}${c.extrapolated ? ", few people this far" : ""}</span>`;
    }
  }
  note.textContent = clamped !== rating
    ? `The table runs from 800 to 2200; this is the conversion at ${clamped}.`
    : "These convert a level. One person's rating in the other pool scatters about 360 points either way around it, because people are better at one cadence or site than another.";
}

form.addEventListener("input", showConversion);
form.addEventListener("submit", (event) => event.preventDefault());
showConversion();

// The first year against 2026, one clock and every clock.
const rows = [];
const first = (series) => series.find((p) => p.lo != null);
for (const [heading, key, withClock] of [["One clock", "focus", true], ["Every clock, the clock held fixed", "all", false]]) {
  rows.push({ heading: true, label: heading });
  for (const pool of POOLS) {
    const p = first(data[key][pool]);
    const name = withClock ? `${pool} ${data.clocks[pool]}` : pool;
    rows.push({
      label: `${name}, ${p.year}`,
      title: `${heading}: ${name}, ${p.year} against 2026`,
      est: p.est, lo: p.lo, hi: p.hi,
    });
  }
}
const versus = document.getElementById("chart-versus");
intervalChart(versus, {
  rows,
  domain: [-3, 3],
  ticks: [-3, -2, -1, 0, 1, 2, 3],
  format: (v, d = 0) => signed(v, d),
  unit: " accuracy points",
  ariaLabel: "How much more accurately a given rating played in the first year than in 2026, by pool",
  zeroLabel: "same as in 2026",
});
numbersTable(versus, ["", "Accuracy points", "95% interval"], rows.filter((r) => !r.heading).map((r) => [
  r.title, signed(r.est, 2), `${signed(r.lo, 2)} to ${signed(r.hi, 2)}`,
]));

// Year by year, one pool at a time.
const years = document.getElementById("chart-years");
const choice = years.querySelector("fieldset");
const target = document.createElement("div");
years.append(target);

function drawYears(pool) {
  target.replaceChildren();
  const series = [
    ["One clock", "var(--g2)", data.focus[pool], `One clock, ${data.clocks[pool]}`],
    ["Every clock", "var(--g4)", data.all[pool], "Every clock"],
  ].map(([name, color, points, long]) => ({
    name: long,
    color,
    points: points.map((p) => ({ x: p.year, y: p.est, lo: p.lo, hi: p.hi, label: p.lo == null ? `${p.year}, the reference` : String(p.year) })),
  }));
  lineChart(target, {
    series,
    xDomain: [2014, 2026],
    yMin: -5,
    yMax: 4,
    yTicks: [-4, -2, 0, 2, 4],
    format: (v, d = 0) => signed(v, d),
    step: "year",
    missing: "no rapid pool",
    ariaLabel: `${pool}: how much more accurately a given rating played each year than in 2026`,
  });
  const allYears = [...new Set(series.flatMap((s) => s.points.map((p) => p.x)))].sort();
  numbersTable(target, ["Year", ...series.map((s) => s.name)], allYears.map((year) => [
    String(year),
    ...series.map((s) => {
      const p = s.points.find((q) => q.x === year);
      if (!p) return "no rapid pool";
      return p.lo == null ? "reference" : `${signed(p.y, 2)} (${signed(p.lo, 2)} to ${signed(p.hi, 2)})`;
    }),
  ]));
}

choice.addEventListener("change", (event) => drawYears(event.target.value));
drawYears(choice.querySelector("input:checked").value);
