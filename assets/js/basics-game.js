// Scholar's mate, move by move, to learn how moves are written.
import { steppedDiagram } from "./board.js";
import { loadData, t } from "./text.js";

const data = await loadData("traps");

const NOTES = {
  0: { text: t("The starting position. Press Next move.", "La position de départ. Appuyez sur Coup suivant.") },
  1: { text: t("A pawn goes to e4. No letter: it is a pawn.", "Un pion va en e4. Pas de lettre : c'est un pion.") },
  2: { text: t("Black answers with a pawn on e5. The dots show that it is Black's move.", "Les Noirs répondent par un pion en e5. Les points de suspension indiquent un coup des Noirs.") },
  3: { text: t("The bishop comes out and already looks at f7, next to the black king.", "Le fou sort et regarde déjà f7, à côté du roi noir.") },
  4: { text: t("A knight comes out: a normal move.", "Un cavalier sort : un coup normal.") },
  5: { text: t("The trap is set. Queen and bishop both aim at f7.", "Le piège est tendu. La dame et le fou visent tous les deux f7.") },
  6: {
    nag: "??",
    kind: "blunder",
    text: t("It attacks the queen, so it looks natural. But it leaves f7 undefended: a blunder.", "Il attaque la dame, donc il paraît naturel. Mais il laisse f7 sans défense suffisante : une gaffe."),
  },
  7: { text: t("The queen captures on f7, protected by the bishop. The king has no way out: checkmate.", "La dame capture en f7, protégée par le fou. Le roi n'a plus d'issue : échec et mat.") },
};

steppedDiagram(document.getElementById("basics-board"), data.boards["scholars-mate"].plies, { start: 0, notes: NOTES });
