import { steppedDiagram, staticDiagram } from "./board.js";
import { lineChart, dumbbellChart, numbersTable, pct } from "./charts.js";
import { fixed, loadData, range, t } from "./text.js";

const data = await loadData("traps");
const COLORS = ["var(--g1)", "var(--g2)", "var(--g3)", "var(--g4)"];
const QUARTERS = {
  Q1: t("Jan-Mar", "janv.-mars"),
  Q2: t("Apr-Jun", "avril-juin"),
  Q3: t("Jul-Sep", "juil.-sept."),
  Q4: t("Oct-Dec", "oct.-déc."),
};
const quarterLabel = (q) => `${QUARTERS[q.slice(4)]} ${q.slice(0, 4)}`;
const VIDEO = { x: 2020 + 7 / 12, label: t("Rosen's video, Aug 2020", "Vidéo de Rosen, août 2020") };

const FRENCH_TRAPS = {
  "Blackburne Shilling Gambit": "Gambit Blackburne Shilling",
  "Caro-Kann smothered mate": "Mat étouffé, Caro-Kann",
  "Englund Gambit, 6.Bc3": "Gambit Englund, 6.Fc3",
  "Englund Gambit, Rosen's trap": "Englund, piège de Rosen",
  "Kieninger trap": "Piège de Kieninger",
  "Lasker trap": "Piège de Lasker",
  "Noah's Ark trap": "Arche de Noé",
  "Scholar's mate": "Mat du berger",
  "Siberian trap": "Piège sibérien",
  "Stafford Gambit": "Gambit Stafford",
};
const trapName = (name) => t(name, FRENCH_TRAPS[name] || name);

// The Stafford, move by move. Ply numbers count half-moves from the start.
const STAFFORD_NOTES = {
  1: { text: t("The game opens as usual.", "La partie commence normalement.") },
  3: { text: t("White attacks the pawn on e5.", "Les Blancs attaquent le pion e5.") },
  4: { text: t("Black defends by attacking e4 instead: the Petrov Defence.", "Les Noirs répondent en attaquant e4 : c'est la défense Petrov.") },
  5: { text: t("White takes the pawn.", "Les Blancs prennent le pion.") },
  6: {
    nag: "!?",
    text: t("The Stafford Gambit. Black does not win the pawn back and brings out a piece instead. In 2018 about 5% of Lichess players chose this move. In 2021, over half did, at 1200 to 1999.", "Le gambit Stafford. Les Noirs ne reprennent pas le pion et sortent une pièce. En 2018, environ 5 % des joueurs de Lichess choisissaient ce coup. En 2021, plus de la moitié, entre 1200 et 1999."),
  },
  7: { text: t("White takes the knight.", "Les Blancs prennent le cavalier.") },
  8: { text: t("Black takes back towards the centre, opening lines for the queen and the bishop.", "Les Noirs reprennent vers le centre et ouvrent des lignes pour la dame et le fou.") },
  9: { text: t("A natural move: it guards the pawn on e4 and frees the bishop on c1.", "Un coup naturel : il protège le pion e4 et libère le fou c1.") },
  10: {
    text: t("The trap is set. White is to move, and the obvious moves lose. This is the position the study watches.", "Le piège est tendu. C'est aux Blancs de jouer, et les coups évidents perdent. C'est la position que suit l'étude."),
  },
  11: {
    nag: "??",
    kind: "blunder",
    text: t("Pins the knight to the queen, and loses. In 2018 and 2019, 27% of victims at 1200 to 1599 on Lichess played a losing move here. In 2025, 16% did.", "Cloue le cavalier sur la dame, et perd. En 2018 et 2019, 27 % des victimes entre 1200 et 1599 sur Lichess jouaient ici un coup perdant. En 2025, 16 %."),
  },
  12: { nag: "!", text: t("Black ignores the pin and gives up the queen.", "Les Noirs ignorent le clouage et donnent la dame.") },
  13: { text: t("White takes it.", "Les Blancs la prennent.") },
  14: { text: t("Check.", "Échec.") },
  15: { text: t("The only move.", "Le seul coup.") },
  16: { text: t("Checkmate. White had a queen more and lost.", "Échec et mat. Les Blancs avaient une dame de plus et ont perdu.") },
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
    [t("Quarter", "Trimestre"), ...data.groups],
    quarters.map((q) => [
      quarterLabel(q),
      ...data.groups.map((g) => {
        const p = data.stafford[g].find((r) => r.quarter === q);
        return p && p[key] != null ? pct(p[key], 1) : t("too few games", "trop peu de parties");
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
  ariaLabel: t("Share of Lichess games that enter the Stafford Gambit with 3...Nc6, by quarter and rating group, 2018 to 2025", "Part des parties Lichess qui entrent dans le gambit Stafford par 3...Cc6, par trimestre et tranche de classement, 2018 à 2025"),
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
  ariaLabel: t("Share of Lichess victims who play a losing move in the Stafford trap position, by quarter and rating group, 2018 to 2025", "Part des victimes sur Lichess qui jouent un coup perdant dans la position du piège Stafford, par trimestre et tranche de classement, 2018 à 2025"),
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
      label: trapName(r.name),
      before: r.before,
      after: r.after,
      note: r.event_kind === "video" ? `${t("Video in", "Vidéo :")} ${r.event}` : t("No video: dated by the 2020 boom", "Pas de vidéo : daté par le boom de 2020"),
    }));
  dumbbellChart(chartBox, {
    rows,
    beforeLabel: t("Before the event", "Avant l'événement"),
    afterLabel: t("From a year after", "À partir d'un an après"),
    ariaLabel: t(
      `Share of Lichess victims rated ${group} who fall for each trap, before its event and from a year after`,
      `Part des victimes classées ${group} sur Lichess qui tombent dans chaque piège, avant son événement et à partir d'un an après`,
    ),
  });
  numbersTable(
    chartBox,
    [t("Trap", "Piège"), t("Event", "Événement"), t("Before", "Avant"), t("After", "Après"), t("Change (95% interval)", "Écart (intervalle à 95 %)")],
    rows.map((r, i) => {
      const src = data.before_after.filter((x) => x.group === group).sort((a, b) => a.change - b.change)[i];
      return [
        r.label,
        src.event_kind === "video" ? `${t("video", "vidéo")}, ${src.event}` : t("2020 boom", "boom de 2020"),
        pct(r.before, 1),
        pct(r.after, 1),
        `${fixed(src.change * 100, 1)} (${range(fixed(src.change_lo * 100, 1), fixed(src.change_hi * 100, 1))})`,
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
