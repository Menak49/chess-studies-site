# Design notes

The site should read like a chess book, not like a dashboard. One loud element
per page, a board or a scoresheet in the page's margin that the reader can
play with (a losing streak, a break, a rating gap, a rating to convert);
everything else stays quiet.

## Tokens

| Name | Value | Use |
|---|---|---|
| Paper | `#ffffff` | Page and the light squares |
| Ink | `#1b2340` | Text, board frame, hatching, pieces |
| Ink soft | `#4a5270` | Secondary text, axis labels |
| Rule | `#d9dce6` | Hairlines between sections and table rows |
| Tint | `#eef1f9` | Hover, the "next game" cell |
| Red | `#b3261e` | Only a losing move: `??`, the square of a blunder, the cost of a loss |
| Rating ramp | `#8fa3d9` `#5a75c4` `#2f4a9a` `#16245a` | Rating groups, light = weaker. Checked as an ordinal ramp. Cadences use it too: bullet g1, blitz g2, rapid g4 |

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
- A series that is a simulation (luck alone) is dashed, never a new hue.
- Tables in the text quote the report; charts and the margin pieces read
  `data/`.
- The studies are a tournament. The home page is the pairings: board, White
  (the question), result, Black (the best objection to the answer), site and date. The result reads
  like a game: 1-0 the answer is yes, 0-1 it is no, ½-½ it depends. Each study
  opens with the seven tags of a game (Games in place of Event, Site, Date,
  Board, White, Black, Result). The search opens the same pairings in a dialog, with the
  basics after them, so it holds any number of pages.
- The basics are for someone who knows nothing about chess. Each page has one
  thing to try in the margin, and a study links only to the basics it needs.
- The quiz is a tournament of one round per study: a right guess is a won game, 1, a wrong
  one a lost game, 0, in red like any loss. Choices follow each answer, so a
  "yes, but only when" is never marked wrong for "yes". They are alike in length
  and tone, and the right one changes place.
- The quiz ends like a tournament, with standings. The other two players are
  real: the games, always right, and chance, which scores one in three.
