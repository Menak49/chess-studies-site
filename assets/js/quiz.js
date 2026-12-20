import { fixed, t } from "./text.js";

// The quiz: guess each answer before reading the study. A right answer is a
// won game (1), a wrong one a lost game (0), written on the reader's scoresheet.
// The score stays in this browser. Change the key when the choices change: a saved
// guess is the position of a choice.
const KEY = "chess-studies-quiz";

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
const questions = [...document.querySelectorAll(".quiz-question")];

function paintQuestion(question) {
  const entry = state[question.dataset.page];
  question.dataset.state = entry ? (entry.right ? "solved" : "missed") : "open";
  question.querySelector(".reveal").hidden = !entry;
  for (const button of question.querySelectorAll("[data-guess]")) {
    button.disabled = Boolean(entry);
    button.toggleAttribute("data-right", Boolean(entry) && button.dataset.guess === question.dataset.correct);
    button.toggleAttribute("data-picked", Boolean(entry) && button.dataset.guess === entry.guess);
  }
  if (entry) {
    question.querySelector(".verdict").textContent = entry.right ? t("Right.", "Exact.") : t("Not this time.", "Pas cette fois.");
  }
}

function paint() {
  let points = 0;
  for (const cell of document.querySelectorAll(".quiz-score td[data-page]")) {
    const entry = state[cell.dataset.page];
    cell.textContent = entry ? (entry.right ? "1" : "0") : "";
    cell.classList.toggle("empty", !entry);
    cell.classList.toggle("lost", Boolean(entry) && !entry.right);
    if (entry?.right) points += 1;
  }
  document.querySelector("[data-points]").textContent = points;
  questions.forEach(paintQuestion);
  paintFinal(points);
}

// The end of the tournament, once every board is played. Two other players are in
// the standings: the games, always right, and chance, one right answer in three.
const final = document.querySelector(".final");
const CHANCE = questions.reduce((sum, question) => sum + 1 / question.querySelectorAll("[data-guess]").length, 0);

function headline(points) {
  if (points === questions.length) return [t("A perfect score!", "Score parfait !"), t("You share first place with the games themselves. Nobody can do better.", "Vous partagez la première place avec les parties elles-mêmes. Personne ne peut faire mieux.")];
  if (points >= questions.length * 0.75) return [t("A very strong tournament", "Un très beau tournoi"), t("Only the games themselves finish ahead of you.", "Seules les parties elles-mêmes finissent devant vous.")];
  if (points >= questions.length / 2) return [t("A good tournament", "Un bon tournoi"), t("You finish well ahead of chance.", "Vous finissez nettement devant le hasard.")];
  if (points > CHANCE) return [t("A close finish", "Une arrivée serrée"), t("You finish just ahead of chance.", "Vous finissez juste devant le hasard.")];
  return [t("Chance beats you", "Le hasard vous bat"), t("Someone answering at random would do a little better on average. Some of these results go against what players believe.", "Quelqu'un qui répond au hasard ferait un peu mieux en moyenne. Certains de ces résultats vont contre ce que croient les joueurs.")];
}

/** The rating at which this score would be the expected one, against players rated 1500. */
function performance(points) {
  const lost = questions.length - points;
  if (!points || !lost) {
    return t("A score of all or nothing has no Elo performance: the formula would go on without end.",
      "Avec tout juste ou tout faux, on ne peut pas calculer de performance Elo : la formule n'aurait pas de fin.");
  }
  const rating = Math.round((1500 + 400 * Math.log10(points / lost)) / 10) * 10;
  return t(`Against opponents rated 1500, this score would be an Elo performance of about ${rating}: the rating of a player who normally gets this result.`,
    `Contre des adversaires classés 1500, ce score donnerait une performance Elo d'environ ${rating} : le classement d'un joueur qui obtient normalement ce résultat.`);
}

function paintFinal(points) {
  final.hidden = questions.some((question) => !state[question.dataset.page]);
  if (final.hidden) return;
  const [title, text] = headline(points);
  final.querySelector("h2").textContent = title;
  final.querySelector(".final-text").textContent = text;
  final.querySelector(".final-performance").textContent = performance(points);

  const players = [
    { name: t("The games", "Les parties"), points: questions.length },
    { name: t("You", "Vous"), points, you: true },
    { name: t("Chance", "Le hasard"), points: CHANCE },
  ].sort((a, b) => b.points - a.points);
  final.querySelector("tbody").replaceChildren(...players.map((player) => {
    const row = document.createElement("tr");
    row.classList.toggle("you", Boolean(player.you));
    const place = 1 + players.filter((other) => other.points > player.points).length;
    const score = fixed(player.points, Number.isInteger(player.points) ? 0 : 1);
    for (const value of [place, player.name, score]) row.insertCell().textContent = value;
    return row;
  }));

  const missed = questions.filter((question) => !state[question.dataset.page].right);
  const list = final.querySelector(".final-missed");
  list.hidden = missed.length === 0;
  list.replaceChildren(t("Studies to read first: ", "Les études à lire en premier : "));
  missed.forEach((question, i) => {
    const link = document.createElement("a");
    link.href = question.dataset.page;
    link.textContent = question.querySelector("h2").textContent;
    list.append(i ? " " : "", link);
  });
}

for (const question of questions) {
  for (const button of question.querySelectorAll("[data-guess]")) {
    button.addEventListener("click", () => {
      const right = button.dataset.guess === question.dataset.correct;
      state[question.dataset.page] = { guess: button.dataset.guess, right };
      save(state);
      paint();
    });
  }
}

for (const button of document.querySelectorAll(".pz-reset")) {
  button.addEventListener("click", () => {
    state = {};
    save(state);
    paint();
    questions[0]?.querySelector("[data-guess]")?.focus();
  });
}

paint();
