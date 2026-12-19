import { staticDiagram } from "./board.js";
import { loadData } from "./text.js";

const data = await loadData("traps");
const stafford = data.boards.stafford;
staticDiagram(document.getElementById("home-board"), stafford.plies, stafford.bait_ply);
