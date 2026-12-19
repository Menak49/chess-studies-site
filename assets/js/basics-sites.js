// The clock sheet: what a clock like 3+2 means, and its cadence on each site.
import { CADENCE_NAMES, t } from "./text.js";

// A cadence ends where the next begins, in seconds for one player.
const LIMITS = {
  chesscom: [[180, "bullet"], [600, "blitz"], [Infinity, "rapid"]],
  lichess: [[180, "bullet"], [480, "blitz"], [1500, "rapid"]],
};
const MOVES = 40; // the sites count a game as 40 moves

const sheet = document.getElementById("clock-sheet");
const cell = (name) => sheet.querySelector(`[data-cell="${name}"]`);
const verdict = sheet.querySelector(".verdict");

function show() {
  const clock = sheet.elements.clock.value;
  const [minutes, added] = clock.split("+").map(Number);
  const seconds = minutes * 60 + MOVES * added;
  cell("start").textContent = `${minutes} min`;
  cell("added").textContent = `${added} s`;
  for (const [site, limits] of Object.entries(LIMITS)) {
    const [, cadence] = limits.find(([end]) => seconds < end);
    cell(site).textContent = CADENCE_NAMES[cadence];
  }
  const length = `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ""}`;
  const differ = cell("chesscom").textContent !== cell("lichess").textContent;
  verdict.textContent = t(
    `Over 40 moves, that is ${length} for each player.${differ ? " The two sites do not put it in the same cadence." : ""}`,
    `Sur 40 coups, cela fait ${length} par joueur.${differ ? " Les deux sites ne le rangent pas dans la même cadence." : ""}`,
  );
}

sheet.addEventListener("change", show);
show();
