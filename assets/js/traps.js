import { steppedDiagram, staticDiagram } from "./board.js";
import { lineChart, dumbbellChart, numbersTable, pct } from "./charts.js";

const data = await (await fetch("data/traps.json")).json();
const COLORS = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)"];
const QUARTERS = { Q1: "Jan-Mar", Q2: "Apr-Jun", Q3: "Jul-Sep", Q4: "Oct-Dec" };
const quarterLabel = (q) => `${QUARTERS[q.slice(4)]} ${q.slice(0, 4)}`;
const VIDEO = { x: 2020 + 7 / 12, label: "Rosen's video, Aug 2020" };

// The Stafford, move by move. Ply numbers count half-moves from the start.
const STAFFORD_NOTES = {
  1: { text: "The game opens as usual." },
  3: { text: "White attacks the pawn on e5." },
  4: { text: "Black defends by attacking e4 instead: the Petrov Defence." },
  5: { text: "White takes the pawn." },
  6: {
    nag: "!?",
    text: "The Stafford Gambit. Black does not win the pawn back and brings out a piece instead. In 2018 about 5% of Lichess players chose this move. In 2021, over half did, at 1200 to 1999.",
  },
  7: { text: "White takes the knight." },
  8: { text: "Black takes back towards the centre, opening lines for the queen and the bishop." },
  9: { text: "A natural move: it guards the pawn on e4 and frees the bishop on c1." },
  10: {
    text: "The trap is set. White is to move, and the obvious moves lose. This is the position the study watches.",
  },
  11: {
    nag: "??",
    kind: "blunder",
    text: "Pins the knight to the queen, and loses. In 2018 and 2019, 27% of victims at 1200 to 1599 on Lichess played a losing move here. In 2025, 16% did.",
  },
  12: { nag: "!", text: "Black ignores the pin and gives up the queen." },
  13: { text: "White takes it." },
  14: { text: "Check." },
  15: { text: "The only move." },
  16: { text: "Checkmate. White had a queen more and lost." },
};

steppedDiagram(document.getElementById("stafford-board"), data.boards.stafford.plies, {
  start: data.boards.stafford.bait_ply,
  notes: STAFFORD_NOTES,
});

staticDiagram(document.getElementById("scholar-board"), data.boards["scholars-mate"].plies, data.boards["scholars-mate"].bait_ply);

// Stafford: entry rate and fall rate by quarter.
function staffordSeries(key) {
  return data.groups.map((group, i) => ({
    name: group,
    color: COLORS[i],
    points: data.stafford[group].map((p) => ({
      x: p.x,
      y: p[key],
      lo: p[`${key}_lo`],
      hi: p[`${key}_hi`],
      label: quarterLabel(p.quarter),
    })),
  }));
}

function staffordTable(container, key) {
  const quarters = data.stafford[data.groups[0]].map((p) => p.quarter);
  numbersTable(
    container,
    ["Quarter", ...data.groups],
    quarters.map((q) => [
      quarterLabel(q),
      ...data.groups.map((g) => {
        const p = data.stafford[g].find((r) => r.quarter === q);
        return p && p[key] != null ? pct(p[key], 1) : "too few games";
      }),
    ]),
  );
}

const entry = document.getElementById("chart-entry");
lineChart(entry, {
  series: staffordSeries("entry"),
  xDomain: [2018, 2026],
  yMax: 0.6,
  yTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
  format: (v, d = 0) => pct(v, d),
  events: [VIDEO],
  ariaLabel: "Share of Lichess games that enter the Stafford Gambit with 3...Nc6, by quarter and rating group, 2018 to 2025",
});
staffordTable(entry, "entry");

const fall = document.getElementById("chart-fall");
lineChart(fall, {
  series: staffordSeries("fall"),
  xDomain: [2018, 2026],
  yMax: 0.45,
  yTicks: [0, 0.1, 0.2, 0.3, 0.4],
  format: (v, d = 0) => pct(v, d),
  events: [VIDEO],
  ariaLabel: "Share of Lichess victims who play a losing move in the Stafford trap position, by quarter and rating group, 2018 to 2025",
});
staffordTable(fall, "fall");

// Every trap, before and after its event.
const others = document.getElementById("chart-others");
const chartBox = document.createElement("div");
const toggle = others.querySelector(".toggle");

function drawOthers(group) {
  chartBox.replaceChildren();
  const rows = data.before_after
    .filter((r) => r.group === group)
    .sort((a, b) => a.change - b.change)
    .map((r) => ({
      label: r.name,
      before: r.before,
      after: r.after,
      note: r.event_kind === "video" ? `Video in ${r.event}` : "No video: dated by the 2020 boom",
    }));
  dumbbellChart(chartBox, {
    rows,
    beforeLabel: "Before the event",
    afterLabel: "From a year after",
    ariaLabel: `Share of Lichess victims rated ${group} who fall for each trap, before its event and from a year after`,
  });
  numbersTable(
    chartBox,
    ["Trap", "Event", "Before", "After", "Change (95% interval)"],
    rows.map((r, i) => {
      const src = data.before_after.filter((x) => x.group === group).sort((a, b) => a.change - b.change)[i];
      return [
        r.label,
        src.event_kind === "video" ? `video, ${src.event}` : "2020 boom",
        pct(r.before, 1),
        pct(r.after, 1),
        `${(src.change * 100).toFixed(1)} (${(src.change_lo * 100).toFixed(1)} to ${(src.change_hi * 100).toFixed(1)})`,
      ];
    }),
  );
}

toggle.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  toggle.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  drawOthers(button.dataset.group);
});
others.append(chartBox);
drawOthers("1200-1599");
