// A printed chess diagram, and a line of moves you can step through.

import { french, t } from "./text.js";

const GLYPHS = {
  K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙",
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};
const TEXT = "︎"; // ask for the text glyph, never the emoji
const FILES = "abcdefgh";
const FIGURINES = { K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘" };

/** Squares of a board FEN, from a8 to h1, as { square, piece }. */
function squaresOf(boardFen) {
  const squares = [];
  boardFen.split("/").forEach((row, r) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < Number(ch); i += 1) {
          squares.push({ square: FILES[file] + (8 - r), piece: null });
          file += 1;
        }
      } else {
        squares.push({ square: FILES[file] + (8 - r), piece: ch });
        file += 1;
      }
    }
  });
  return squares;
}

const PIECE_NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };
const FRENCH_PIECES = {
  K: "roi blanc", Q: "dame blanche", R: "tour blanche", B: "fou blanc", N: "cavalier blanc", P: "pion blanc",
  k: "roi noir", q: "dame noire", r: "tour noire", b: "fou noir", n: "cavalier noir", p: "pion noir",
};

function pieceLabel(piece) {
  if (french) return FRENCH_PIECES[piece];
  const colour = piece === piece.toUpperCase() ? "White" : "Black";
  return `${colour} ${PIECE_NAMES[piece.toLowerCase()]}`;
}

/** SAN with figurines for the pieces, as HTML. */
export function figurine(san) {
  const escaped = san.replace(/[<>&]/g, "");
  return escaped.replace(/[KQRBN]/g, (letter) => `<span class="figurine">${FIGURINES[letter]}${TEXT}</span>`);
}

/** A move number and SAN, e.g. "6.Bg5" or "6...Nxe4", with figurines. */
export function moveText(ply, san) {
  const number = Math.ceil(ply / 2);
  return `${number}${ply % 2 === 1 ? "." : "…"}${figurine(san)}`;
}

function buildBoard(container) {
  const wrap = document.createElement("div");
  wrap.className = "board-wrap";
  const ranks = document.createElement("div");
  ranks.className = "ranks";
  ranks.setAttribute("aria-hidden", "true");
  for (let r = 8; r >= 1; r -= 1) {
    const span = document.createElement("span");
    span.textContent = r;
    ranks.append(span);
  }
  const board = document.createElement("div");
  board.className = "board";
  board.setAttribute("role", "img");
  const files = document.createElement("div");
  files.className = "files";
  files.setAttribute("aria-hidden", "true");
  for (const f of FILES) {
    const span = document.createElement("span");
    span.textContent = f;
    files.append(span);
  }
  wrap.append(ranks, board, files);
  container.prepend(wrap);
  return board;
}

/** Draw a position. `moved` marks the squares of the last move; `fell` paints them red. */
function drawPosition(board, boardFen, { from = null, to = null, fell = false, animate = false } = {}) {
  board.replaceChildren();
  const described = [];
  for (const { square, piece } of squaresOf(boardFen)) {
    const file = FILES.indexOf(square[0]);
    const rank = Number(square[1]);
    const cell = document.createElement("div");
    cell.className = `sq ${(file + rank) % 2 === 0 ? "light" : "dark"}`;
    if (square === from || square === to) {
      cell.classList.add("moved");
      if (fell) cell.classList.add("fell");
    }
    if (piece) {
      const holder = document.createElement("span");
      holder.className = "piece";
      holder.setAttribute("aria-hidden", "true");
      const blank = document.createElement("span");
      blank.className = "blank";
      blank.textContent = GLYPHS[piece.toLowerCase()] + TEXT;
      const glyph = document.createElement("span");
      glyph.className = "glyph";
      glyph.textContent = GLYPHS[piece] + TEXT;
      holder.append(blank, glyph);
      if (animate && square === to && from) {
        const dx = FILES.indexOf(from[0]) - file;
        const dy = rank - Number(from[1]);
        holder.style.setProperty("--dx", `${dx * 100}%`);
        holder.style.setProperty("--dy", `${dy * 100}%`);
        holder.classList.add("arrived");
      }
      cell.append(holder);
      described.push(`${pieceLabel(piece)} ${square}`);
    }
    board.append(cell);
  }
  board.setAttribute("aria-label", `${t("Board:", "Échiquier :")} ${described.join(", ")}.`);
}

/** A still diagram of one position. */
export function staticDiagram(figure, plies, ply) {
  const board = buildBoard(figure);
  const step = plies[ply];
  drawPosition(board, step.fen, { from: step.from, to: step.to });
}

/**
 * A line you can step through.
 * notes: { [ply]: { nag, kind, text } } where kind "blunder" paints the move red.
 */
export function steppedDiagram(figure, plies, { start = 0, notes = {} } = {}) {
  const board = buildBoard(figure);
  const last = plies.length - 1;
  let current = start;

  const list = document.createElement("ol");
  list.className = "moves";
  list.setAttribute("aria-label", t("Moves", "Coups"));
  const buttons = [];
  for (let ply = 1; ply <= last; ply += 1) {
    const item = document.createElement("li");
    if (ply % 2 === 1) {
      const num = document.createElement("span");
      num.className = "num";
      num.textContent = `${Math.ceil(ply / 2)}.`;
      item.append(num);
    }
    const button = document.createElement("button");
    button.type = "button";
    const note = notes[ply];
    const nag = note && note.nag ? `<span class="nag ${note.kind || ""}">${note.nag}</span>` : "";
    button.innerHTML = figurine(plies[ply].san) + nag;
    button.addEventListener("click", () => go(ply, false));
    item.append(button);
    list.append(item);
    buttons[ply] = button;
  }

  const stepper = document.createElement("div");
  stepper.className = "stepper";
  const make = (label, target) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => go(target(), true));
    stepper.append(button);
    return button;
  };
  const first = make(t("Start", "Début"), () => 0);
  const back = make(t("Back", "Retour"), () => Math.max(0, current - 1));
  const next = make(t("Next move", "Coup suivant"), () => Math.min(last, current + 1));
  const end = make(t("End", "Fin"), () => last);

  const comment = document.createElement("p");
  comment.className = "comment";
  comment.setAttribute("aria-live", "polite");

  const caption = figure.querySelector("figcaption");
  figure.insertBefore(list, caption);
  figure.insertBefore(stepper, caption);
  figure.insertBefore(comment, caption);

  function go(ply, fromStepper) {
    const forwardOne = ply === current + 1;
    current = ply;
    const step = plies[ply];
    const note = notes[ply];
    drawPosition(board, step.fen, {
      from: step.from,
      to: step.to,
      fell: Boolean(note && note.kind === "blunder"),
      animate: forwardOne,
    });
    buttons.forEach((button, i) => {
      if (!button) return;
      if (i === ply) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    const said = ply === 0 ? "" : `<strong>${moveText(ply, step.san)}${note && note.nag ? note.nag : ""}</strong> `;
    comment.innerHTML = said + (note && note.text ? note.text : "");
    first.disabled = back.disabled = ply === 0;
    next.disabled = end.disabled = ply === last;
    if (fromStepper && document.activeElement && document.activeElement.disabled) {
      (ply === last ? back : next).focus();
    }
  }

  figure.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") go(Math.min(last, current + 1), true);
    else if (event.key === "ArrowLeft") go(Math.max(0, current - 1), true);
    else if (event.key === "Home") go(0, true);
    else if (event.key === "End") go(last, true);
    else return;
    event.preventDefault();
  });

  go(start, false);
  return { go };
}
