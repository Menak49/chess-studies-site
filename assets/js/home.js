import { staticDiagram } from "./board.js";

const data = await (await fetch("data/traps.json")).json();
const stafford = data.boards.stafford;
staticDiagram(document.getElementById("home-board"), stafford.plies, stafford.bait_ply);
