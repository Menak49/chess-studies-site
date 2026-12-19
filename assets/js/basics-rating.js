// The Elo calculator: two ratings, the score they predict and what one game moves.
import { count, fixed, t } from "./text.js";
import { signed } from "./charts.js";

const MULTIPLIER = 16; // chess.com, between regular players
const sheet = document.getElementById("elo-sheet");
const cell = (name) => sheet.querySelector(`[data-cell="${name}"]`);
const verdict = sheet.querySelector(".verdict");

const expectedScore = (gap) => 1 / (1 + 10 ** (-gap / 400));

function show() {
  const you = sheet.elements.you.valueAsNumber;
  const opponent = sheet.elements.opponent.valueAsNumber;
  if (!Number.isFinite(you) || !Number.isFinite(opponent)) return;
  const gap = you - opponent;
  const expected = expectedScore(gap);
  cell("expected").textContent = fixed(expected * 100);
  for (const [name, score] of [["win", 1], ["draw", 0.5], ["loss", 0]]) {
    const change = MULTIPLIER * (score - expected);
    cell(name).textContent = signed(change, 1);
    cell(name).classList.toggle("cost", Number(change.toFixed(1)) < 0);
  }
  const size = count(Math.abs(gap));
  let sentence = t("You are equals: a win and a loss are worth the same.", "Vous êtes à égalité : une victoire et une défaite valent autant.");
  if (gap > 0) sentence = t(`You are the favourite by ${size} points: a loss costs more than a win brings.`, `Vous êtes favori, avec un écart de ${size} : une défaite coûte plus qu'une victoire ne rapporte.`);
  if (gap < 0) sentence = t(`Your opponent is the favourite by ${size} points: a win brings more than a loss costs.`, `L'adversaire est favori, avec un écart de ${size} : une victoire rapporte plus qu'une défaite ne coûte.`);
  verdict.textContent = `${sentence} ${t("Points as on chess.com, between regular players.", "Points comme sur chess.com, entre joueurs réguliers.")}`;
}

sheet.addEventListener("input", show);
sheet.addEventListener("submit", (event) => event.preventDefault());
show();
