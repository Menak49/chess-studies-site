import { t } from "./text.js";

// The puzzle: guess each answer before reading the study. A right answer is a
// won game (1), a wrong one a lost game (0), written on the reader's scoresheet.
// The score stays in this browser. Change the key when the choices change: a saved
// guess is the position of a choice.
const KEY = "chess-studies-puzzle-2";

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private browsing: the score lasts as long as the page.
  }
}

let state = load();
const puzzles = [...document.querySelectorAll(".puzzle")];

function paintPuzzle(puzzle) {
  const entry = state[puzzle.dataset.page];
  puzzle.dataset.state = entry ? (entry.right ? "solved" : "missed") : "open";
  puzzle.querySelector(".reveal").hidden = !entry;
  for (const button of puzzle.querySelectorAll("[data-guess]")) {
    button.disabled = Boolean(entry);
    button.toggleAttribute("data-right", Boolean(entry) && button.dataset.guess === puzzle.dataset.correct);
    button.toggleAttribute("data-picked", Boolean(entry) && button.dataset.guess === entry.guess);
  }
  if (entry) {
    puzzle.querySelector(".verdict").textContent = entry.right ? t("Right.", "Exact.") : t("Not this time.", "Pas cette fois.");
  }
}

function paint() {
  let points = 0;
  for (const cell of document.querySelectorAll(".puzzle-score td[data-page]")) {
    const entry = state[cell.dataset.page];
    cell.textContent = entry ? (entry.right ? "1" : "0") : "";
    cell.classList.toggle("empty", !entry);
    cell.classList.toggle("lost", Boolean(entry) && !entry.right);
    if (entry?.right) points += 1;
  }
  document.querySelector("[data-points]").textContent = points;
  puzzles.forEach(paintPuzzle);
}

for (const puzzle of puzzles) {
  for (const button of puzzle.querySelectorAll("[data-guess]")) {
    button.addEventListener("click", () => {
      const right = button.dataset.guess === puzzle.dataset.correct;
      state[puzzle.dataset.page] = { guess: button.dataset.guess, right };
      save(state);
      paint();
    });
  }
}

document.querySelector(".pz-reset").addEventListener("click", () => {
  state = {};
  save(state);
  paint();
  puzzles[0]?.querySelector("[data-guess]")?.focus();
});

paint();
