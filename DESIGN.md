# Design notes

The site should read like a chess book, not like a dashboard. One loud element
per page, the board or the scoresheet; everything else stays quiet.

## Tokens

| Name | Value | Use |
|---|---|---|
| Paper | `#ffffff` | Page and the light squares |
| Ink | `#1b2340` | Text, board frame, hatching, pieces |
| Ink soft | `#4a5270` | Secondary text, axis labels |
| Rule | `#d9dce6` | Hairlines between sections and table rows |
| Tint | `#eef1f9` | Hover, the "next game" cell |
| Red | `#b3261e` | Only a losing move: `??`, the square of a blunder, the cost of a loss |
| Rating ramp | `#8fa3d9` `#5a75c4` `#2f4a9a` `#16245a` | Rating groups, light = weaker. Checked as an ordinal ramp |

Type: Literata for titles, Public Sans for text, numbers and charts, Noto Sans
Symbols 2 for pieces and figurines (piece letters in moves are figurines).

## Rules kept so far

- Dark squares are hatched, as in printed diagrams. Pieces sit on a paper
  silhouette so the hatching never runs through them.
- Headings are the reader's question; the lede answers it.
- No cards, shadows on content, all-caps labels, numbered markers, scroll
  animations, or arrows in links. The only motion is a piece sliding when you
  step forward one move, and it is off under reduced motion.
- Every chart has a legend or direct labels, a tooltip on hover and keyboard
  focus, and a "Show the numbers" table.
- Numbers on a page are the study's own, read from `data/`. Where the text
  quotes a number, it is the report's.
