"""Write the studies list into every page: the header, the pairings, the game
header of each study, the previous/next links and the puzzle.

The list of studies lives here and only here. To add a study: write its page,
add one entry to STUDIES, then run

    python tools/nav.py

Every page exists twice: in English at the root, in French in fr/. The texts of
both are here, the French of a study under its fr key.

Each page holds generated blocks between marker comments:
  <!-- language -->      the other language of the page, and the script that picks one (every page)
  <!-- studies-menu -->  the header links and the pairings dialog (every page)
  <!-- game-header -->   the seven tags of the study, as on a scoresheet (study pages)
  <!-- pager -->         previous and next study (study pages)
  <!-- pairings -->      the pairings sheet (home page)
  <!-- guides -->        the list of the basics (basics page)
  <!-- puzzles -->       the questions and the scoresheet (puzzle page)
"""
from __future__ import annotations

import html
import re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent

#: Where GitHub Pages serves the site. Search engines need full addresses to
#: link the two languages of a page.
ADDRESS = "https://menak49.github.io/chess-studies-site/"

#: Sections in the order the pairings show them.
GROUPS = ["How people play", "How ratings work"]

#: In board order. result: 1-0 the answer is yes, 0-1 it is no, ½-½ it depends.
#: short is the answer in a line, answer the home page's sentence (the puzzle
#: shows it once you have guessed). sample, site and date are the study's data.
#: doubt is the best objection to the answer, from the study's "How to read it".
#: choices are the puzzle's answers, correct the index of the right one: keep them
#: alike in length and tone, so the wording does not give the answer away.
STUDIES = [
    dict(page="opening-traps.html", group="How people play",
         question="Do players learn opening traps?", result="½-½",
         short="Yes, when a video makes a trap famous. Traps nobody made famous barely moved.",
         answer="Yes, when a video makes a trap famous. After Eric Rosen's Stafford Gambit video, the share of victims who fell for it was roughly halved at 1200 to 1999. Most traps nobody made famous barely moved.",
         sample="Eleven traps", site="Lichess and chess.com", date="2018 to 2025",
         doubt="A falling rate is not proof of learning: the players changed too.",
         choices=["Most traps catch far fewer players now", "Only a few traps catch far fewer players now", "Most traps catch far more players now"], correct=1,
         fr=dict(
             question="Les joueurs apprennent-ils les pièges d'ouverture ?",
             short="Oui, quand une vidéo rend un piège célèbre. Les autres pièges n'ont presque pas bougé.",
             answer="Oui, quand une vidéo rend un piège célèbre. Après la vidéo d'Eric Rosen sur le gambit Stafford, la part des victimes qui tombaient dedans a été divisée par deux environ entre 1200 et 1999. La plupart des pièges restés dans l'ombre n'ont presque pas bougé.",
             sample="Onze pièges", site="Lichess et chess.com", date="2018 à 2025",
             doubt="Un taux qui baisse ne prouve pas un apprentissage : les joueurs ont changé aussi.",
             choices=["La plupart des pièges attrapent bien moins de joueurs",
                      "Seuls quelques pièges attrapent bien moins de joueurs",
                      "La plupart des pièges attrapent bien plus de joueurs"])),
    dict(page="tilt.html", group="How people play",
         question="Is the game after a loss worse?", result="1-0",
         short="Yes, by about 9 rating points, and 16 after three losses in a row.",
         answer="Yes, by about 9 rating points, and 16 after three losses in a row. Starting the next game a minute later changes nothing. A break of a few hours removes most of it.",
         sample="972 players, 5 million games", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="It may be a lift after a win as much as a drop after a loss.",
         choices=["Yes, by about 10 rating points", "Yes, by about 50 rating points", "No, it goes as well as any other"], correct=0,
         fr=dict(
             question="Joue-t-on moins bien après une défaite ?",
             short="Oui, d'environ 9 points de classement, et 16 après trois défaites de suite.",
             answer="Oui, d'environ 9 points de classement, et 16 après trois défaites de suite. Attendre une minute avant de relancer ne change rien. Une pause de quelques heures efface presque tout.",
             sample="972 joueurs, 5 millions de parties", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="C'est peut-être un élan après une victoire autant qu'une baisse après une défaite.",
             choices=["Oui, d'environ 10 points de classement",
                      "Oui, d'environ 50 points de classement",
                      "Non, on joue aussi bien que d'habitude"])),
    dict(page="rust.html", group="How people play",
         question="Do chess players get rusty?", result="1-0",
         short="Yes, after a month or more away: about 28 points in the first ten games. A first sample showed none.",
         answer="Yes, after a month or more away: about 28 rating points below similar players in the first ten games, still 17 after a hundred. A first sample showed no rust, and we do not know why.",
         sample="1,440 breaks of a month or more", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="Players who never came back are missing.",
         choices=["No, a month away changes nothing", "Yes, about 30 points, gone after ten games", "Yes, about 30 points, still felt after fifty games"], correct=2,
         fr=dict(
             question="Les joueurs d'échecs rouillent-ils ?",
             short="Oui, après un mois d'absence ou plus : environ 28 points sur les dix premières parties. Un premier échantillon ne montrait rien.",
             answer="Oui, après un mois d'absence ou plus : environ 28 points de classement sous des joueurs comparables sur les dix premières parties, et encore 17 après cent. Un premier échantillon ne montrait aucune rouille, et nous ne savons pas pourquoi.",
             sample="1 440 pauses d'un mois ou plus", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="Les joueurs qui ne sont jamais revenus manquent.",
             choices=["Non, un mois d'absence ne change rien",
                      "Oui, environ 30 points, oubliés après dix parties",
                      "Oui, environ 30 points, encore sensibles après cinquante"])),
    dict(page="rating-peaks.html", group="How people play",
         question="Is a rating peak real?", result="½-½",
         short="Mostly: a third of a 200-point climb lasts, but the engine sees no better moves.",
         answer="Mostly, at 200 points in a month: luck alone makes one such climb in six, and a third of the height lasts. But the engine sees no better moves behind it.",
         sample="5,552 climbs by 787 players", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="Only players still active in 2026 were followed, so climbs may look more lasting than they are.",
         choices=["Yes, most of a 200-point climb lasts", "Partly, about a third of it lasts", "No, all of it is lost within three months"], correct=1,
         fr=dict(
             question="Un pic de classement est-il réel ?",
             short="En grande partie : un tiers d'une montée de 200 points dure, mais le moteur ne voit pas de meilleurs coups.",
             answer="En grande partie, pour 200 points en un mois : le hasard seul ne fait qu'une de ces montées sur six, et un tiers de la hauteur dure. Mais le moteur ne voit pas de meilleurs coups derrière.",
             sample="5 552 montées de 787 joueurs", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="Seuls des joueurs encore actifs en 2026 ont été suivis : les montées peuvent sembler plus durables qu'elles ne le sont.",
             choices=["Oui, l'essentiel d'une montée de 200 points dure",
                      "En partie, environ un tiers de la montée dure",
                      "Non, tout est perdu en moins de trois mois"])),
    dict(page="rating-gaps.html", group="How ratings work",
         question="Is a rating gap worth what the sites say?", result="0-1",
         short="No. The favourite scores less than the gap predicts, on both sites.",
         answer="No. The favourite scores less than the gap predicts, at every gap and on both sites: 82% instead of 88% for 300 points on Lichess, 71% on chess.com. And it gets worse every year.",
         sample="32 million Lichess and 6 million chess.com games", site="Lichess and chess.com", date="2014 to 2026",
         doubt="The cause is not established: noisy ratings explain only part of it.",
         choices=["Yes, the favourite scores as predicted", "No, the favourite scores more", "No, the favourite scores less"], correct=2,
         fr=dict(
             question="Un écart de classement vaut-il ce que disent les sites ?",
             short="Non. Le favori marque moins que l'écart ne le prévoit, sur les deux sites.",
             answer="Non. Le favori marque moins que prévu, à tous les écarts et sur les deux sites : 82 % au lieu de 88 % pour 300 points sur Lichess, 71 % sur chess.com. Et cela s'est aggravé au fil des ans.",
             sample="32 millions de parties Lichess et 6 millions chess.com", site="Lichess et chess.com", date="2014 à 2026",
             doubt="La cause n'est pas établie : le bruit des classements n'en explique qu'une partie.",
             choices=["Oui, le favori marque ce qui est prévu",
                      "Non, le favori marque plus",
                      "Non, le favori marque moins"])),
    dict(page="cheaters.html", group="How ratings work",
         question="What do cheaters cost honest players?", result="0-1",
         short="Almost no rating: about half a point at any moment.",
         answer="Almost no rating. Most players meet one every month, and few lost points come back, but a rating corrects itself: it sits about half a point lower than without cheaters.",
         sample="648 players, every game of the month", site="Lichess and chess.com", date="July 2026",
         doubt="Only the cheaters who were caught are counted.",
         choices=["Less than 1 point of rating", "About 5 points of rating", "About 20 points of rating"], correct=0,
         fr=dict(
             question="Que coûtent les tricheurs aux joueurs honnêtes ?",
             short="Presque rien au classement : environ un demi-point à tout moment.",
             answer="Presque rien au classement. La plupart des joueurs en croisent un chaque mois, et peu de points perdus sont rendus, mais un classement se corrige tout seul : il est environ un demi-point plus bas que sans tricheurs.",
             sample="648 joueurs, toutes leurs parties du mois", site="Lichess et chess.com", date="Juillet 2026",
             doubt="Seuls les tricheurs qui se sont fait prendre sont comptés.",
             choices=["Moins de 1 point de classement",
                      "Environ 5 points de classement",
                      "Environ 20 points de classement"])),
    dict(page="rating-inflation.html", group="How ratings work",
         question="Do the sites hand out more points in some years?", result="½-½",
         short="chess.com does not. Lichess adds a little to every win, by hand.",
         answer="chess.com does not: one rule for twelve years. Lichess adds a little to every win and has changed the dose by hand, up to 7% in rapid in 2019 to 2021.",
         sample="36.7 million Lichess games, 12.1 million chess.com rating changes", site="Lichess and chess.com", date="2014 to 2026",
         doubt="Lichess does not publish its past settings: they are measured from the games.",
         choices=["Only chess.com does", "Only Lichess does", "Neither does"], correct=1,
         fr=dict(
             question="Les sites donnent-ils plus de points certaines années ?",
             short="chess.com, non. Lichess ajoute un peu à chaque victoire, à la main.",
             answer="chess.com, non : une seule règle depuis douze ans. Lichess ajoute un peu à chaque victoire et a changé la dose à la main, jusqu'à 7 % en rapide de 2019 à 2021.",
             sample="36,7 millions de parties Lichess, 12,1 millions de variations chess.com", site="Lichess et chess.com", date="2014 à 2026",
             doubt="Lichess ne publie pas ses anciens réglages : ils sont mesurés dans les parties.",
             choices=["Seulement chess.com",
                      "Seulement Lichess",
                      "Aucun des deux"])),
    dict(page="rating-drift.html", group="How ratings work",
         question="Is a 1500 today worth a 1500 in 2014?", result="1-0",
         short="As far as the moves can tell, yes.",
         answer="As far as the moves can tell, yes: at a fixed clock nothing moved. And a chess.com rapid 1200 is about a Lichess rapid 1565; the page converts any rating.",
         sample="19,127 games re-scored with Stockfish", site="Lichess and chess.com", date="2014 to 2026",
         doubt="Accuracy is not strength: the style of play may have changed.",
         choices=["No, today's 1500 plays worse", "No, today's 1500 plays better", "Yes, both play equally well"], correct=2,
         fr=dict(
             question="Un 1500 d'aujourd'hui vaut-il un 1500 de 2014 ?",
             short="Autant que les coups permettent d'en juger, oui.",
             answer="Autant que les coups permettent d'en juger, oui : à temps de jeu égal, rien n'a bougé. Et 1200 en rapide sur chess.com correspond à environ 1565 en rapide sur Lichess ; la page convertit tous les classements.",
             sample="19 127 parties réévaluées par Stockfish", site="Lichess et chess.com", date="2014 à 2026",
             doubt="La précision n'est pas la force : le style de jeu a pu changer.",
             choices=["Non, le 1500 d'aujourd'hui joue moins bien",
                      "Non, le 1500 d'aujourd'hui joue mieux",
                      "Oui, les deux jouent aussi bien"])),
]

#: The pages of the basics, in reading order. name is how a study links to it,
#: studies the pages it helps to read.
GUIDES = [
    dict(page="basics-rating.html", name="ratings", question="What is a rating?",
         short="The Elo system: what the number predicts, how many points a win is worth, and what it does not say.",
         studies=["opening-traps.html", "tilt.html", "rust.html", "rating-peaks.html",
                  "rating-gaps.html", "cheaters.html", "rating-inflation.html", "rating-drift.html"],
         fr=dict(name="le classement Elo", question="Qu'est-ce qu'un classement Elo ?",
                 short="Ce que le nombre prédit, combien de points rapporte une victoire, et ce qu'il ne dit pas.")),
    dict(page="basics-sites.html", name="the two sites", question="How do chess.com and Lichess work?",
         short="The clock, bullet, blitz and rapid, and why one player has several ratings.",
         studies=["rating-gaps.html", "cheaters.html", "rating-inflation.html", "rating-drift.html"],
         fr=dict(name="les deux sites", question="Comment marchent chess.com et Lichess ?",
                 short="La pendule, le bullet, le blitz et le rapide, et pourquoi un joueur a plusieurs classements.")),
    dict(page="basics-game.html", name="reading a game", question="How do you read a chess game?",
         short="How moves are written, what a gambit and a trap are, and how an engine judges a move.",
         studies=["opening-traps.html", "rating-peaks.html", "rating-drift.html"],
         fr=dict(name="lire une partie", question="Comment lire une partie d'échecs ?",
                 short="Comment s'écrivent les coups, ce que sont un gambit et un piège, et comment un moteur juge un coup.")),
    dict(page="basics-numbers.html", name="reading the numbers", question="How do you read the numbers?",
         short="Luck, samples and 95% intervals, and how a comparison can mislead.",
         studies=["tilt.html", "rust.html", "rating-peaks.html", "rating-gaps.html"],
         fr=dict(name="lire les chiffres", question="Comment lire les chiffres ?",
                 short="La chance, les échantillons, l'intervalle à 95 %, et comment une comparaison peut tromper.")),
]

#: The words around the studies, by language.
TEXT = {
    "en": dict(
        folder="", groups=GROUPS,
        legend="1-0 the answer is yes, 0-1 it is no, ½-½ it depends.",
        site_menu="Site", puzzle="Puzzle", studies="Studies", basics="The basics", other_language="Français",
        new_here="New to this? Read first:", helps="Helps with:", all_studies="every study", more_basics="More basics",
        previous_guide="Previous", next_guide="Next",
        pairings="Pairings", close="Close", find="Find a study", find_hint="tilt, rating, Lichess",
        not_found="No study matches these words. Try a site, a year or a word from a question.",
        full_pairings="The full pairings",
        board="Board", question="Question", result="Result", white="White, the question",
        black="Black, the objection", site="Site", date="Date", games="Games",
        as_a_game="The study as a game", more="More studies", previous="Previous board", next="Next board",
        caption="Pairings, {n} boards",
        your_answer="Your answer to board {board}", read="Read the study", facts="Board {board}. {sample}, {site}, {date}.",
        scoresheet="Your scoresheet", scoresheet_caption="Your scoresheet, one column per board",
        points="You have <strong data-points>0</strong> of {n} points.", again="Start again",
    ),
    "fr": dict(
        folder="fr/", groups=["Comment on joue", "Comment marchent les classements"],
        legend="1-0 la réponse est oui, 0-1 c'est non, ½-½ ça dépend.",
        site_menu="Site", puzzle="Puzzle", studies="Études", basics="Les bases", other_language="English",
        new_here="Vous débutez ? À lire d'abord :", helps="Utile pour :", all_studies="toutes les études", more_basics="Autres bases",
        previous_guide="Précédent", next_guide="Suivant",
        pairings="Appariements", close="Fermer", find="Trouver une étude", find_hint="tilt, classement, Lichess",
        not_found="Aucune étude ne contient ces mots. Essayez un site, une année ou un mot d'une question.",
        full_pairings="Tous les appariements",
        board="Échiquier", question="Question", result="Résultat", white="Blancs, la question",
        black="Noirs, l'objection", site="Site", date="Date", games="Parties",
        as_a_game="L'étude comme une partie", more="Autres études", previous="Échiquier précédent", next="Échiquier suivant",
        caption="Appariements, {n} échiquiers",
        your_answer="Votre réponse à l'échiquier {board}", read="Lire l'étude", facts="Échiquier {board}. {sample}, {site}, {date}.",
        scoresheet="Votre feuille de partie", scoresheet_caption="Votre feuille de partie, une colonne par échiquier",
        points="Votre score : <strong data-points>0</strong> sur {n}.", again="Recommencer",
    ),
}

BLOCK = {name: re.compile(rf"<!-- {name} -->.*?<!-- /{name} -->", re.S)
         for name in ("language", "studies-menu", "game-header", "pager", "pairings", "puzzles", "guides")}
SCRIPT = '<script type="module" src="{up}assets/js/menu.js"></script>'
VIEWPORT = '<meta name="viewport" content="width=device-width, initial-scale=1">'


def esc(text: str) -> str:
    return html.escape(text, quote=True)


def spaced(value):
    """French puts a no-break space before : ; ? ! % and inside a long number."""
    if isinstance(value, list):
        return [spaced(v) for v in value]
    value = re.sub(r" (?=[:;?!%])", "\u00a0", value)
    return re.sub(r"(?<!\d)(\d{1,3}) (?=\d{3}(?!\d))", "\\1\u00a0", value)


def localized(entries: list[dict], lang: str) -> list[dict]:
    """Studies or guides with their texts in one language."""
    if lang == "en":
        return entries
    return [{**e, **{key: spaced(value) for key, value in e["fr"].items()}} for e in entries]


def studies(lang: str) -> list[dict]:
    return localized(STUDIES, lang)


def by_group(lang: str):
    for group, name in zip(GROUPS, TEXT[lang]["groups"]):
        yield name, [(board, s) for board, s in enumerate(studies(lang), 1) if s["group"] == group]


def address(page: str) -> str:
    """The home page is its folder."""
    return "" if page == "index.html" else page


def language(page: str, lang: str) -> str:
    """The addresses of both languages, and the script that picks one. Only the
    English pages name a French page to go to."""
    english, french = ADDRESS + address(page), f"{ADDRESS}fr/{address(page)}"
    script = (f'<script src="assets/js/language.js" data-french="fr/{address(page)}"></script>' if lang == "en"
              else '<script src="../assets/js/language.js"></script>')
    return f"""<!-- language -->
  <link rel="alternate" hreflang="en" href="{english}">
  <link rel="alternate" hreflang="fr" href="{french}">
  <link rel="alternate" hreflang="x-default" href="{english}">
  {script}
  <!-- /language -->"""


def header(page: str, lang: str) -> str:
    """The header links and the pairings dialog, searchable."""
    w = TEXT[lang]
    puzzle_mark = ' aria-current="page"' if page == "puzzle.html" else ""
    basics_mark = ' aria-current="page"' if page.startswith("basics") else ""
    other = "fr" if lang == "en" else "en"
    other_page = f"fr/{address(page)}" if lang == "en" else f"../{address(page)}"
    bodies = []
    for group, rows in by_group(lang):
        lines = [f'          <tbody>\n            <tr class="section"><th scope="rowgroup" colspan="3">{group}</th></tr>']
        for board, s in rows:
            words = " ".join((s["question"], group, s["short"], s["sample"], s["site"], s["date"])).lower()
            here = s["page"] == page
            row_class = ' class="current"' if here else ""
            mark = ' aria-current="page"' if here else ""
            lines.append(f'            <tr{row_class} data-search="{esc(words)}">'
                         f'<td class="board-no">{board}</td>'
                         f'<td><a href="{s["page"]}"{mark}>{s["question"]}</a></td>'
                         f'<td class="res">{s["result"]}</td></tr>')
        lines.append("          </tbody>")
        bodies.append("\n".join(lines))
    return f"""<!-- studies-menu -->
    <nav class="head-links" aria-label="{w["site_menu"]}">
      <a href="{other_page}" lang="{other}" hreflang="{other}" data-language="{other}">{w["other_language"]}</a>
      <a href="basics.html"{basics_mark}>{w["basics"]}</a>
      <a href="puzzle.html"{puzzle_mark}>{w["puzzle"]}</a>
      <button type="button" class="menu-button" data-menu-button aria-haspopup="dialog">{w["studies"]} <span class="count">{len(STUDIES)}</span></button>
    </nav>
    <dialog class="boards" aria-labelledby="boards-title">
      <div class="boards-top">
        <h2 id="boards-title">{w["pairings"]}</h2>
        <button type="button" class="close">{w["close"]}</button>
      </div>
      <label class="find">{w["find"]} <input type="search" placeholder="{w["find_hint"]}"></label>
      <table class="pairings">
        <thead><tr><th scope="col">{w["board"]}</th><th scope="col">{w["question"]}</th><th scope="col">{w["result"]}</th></tr></thead>
{chr(10).join(bodies)}
      </table>
      <p class="empty" hidden>{w["not_found"]}</p>
      <p class="legend-results">{w["legend"]} <a href="./">{w["full_pairings"]}</a></p>
    </dialog>
    <!-- /studies-menu -->"""


def game_header(board: int, lang: str) -> str:
    """The Seven Tag Roster of a chess game: Event, Site, Date, Round, White, Black, Result.
    Here the round is the board, the event is the games studied, White asks the
    question and Black objects to the answer. Under it, the basics the study needs."""
    w = TEXT[lang]
    s = studies(lang)[board - 1]
    group = w["groups"][GROUPS.index(s["group"])]
    needed = ", ".join(f'<a href="{g["page"]}">{g["name"]}</a>' for g in localized(GUIDES, lang) if s["page"] in g["studies"])
    return f"""<!-- game-header -->
    <dl class="game-header wide" aria-label="{w["as_a_game"]}">
      <div><dt>{w["games"]}</dt><dd>{s["sample"]}</dd></div>
      <div><dt>{w["site"]}</dt><dd>{s["site"]}</dd></div>
      <div><dt>{w["date"]}</dt><dd>{s["date"]}</dd></div>
      <div><dt>{w["board"]}</dt><dd>{board}, {group.lower()}</dd></div>
      <div><dt>{w["result"]}</dt><dd class="res">{s["result"]}</dd></div>
      <div class="white"><dt>{w["white"]}</dt><dd>{s["question"]}</dd></div>
      <div class="black"><dt>{w["black"]}</dt><dd>{s["doubt"]}</dd></div>
    </dl>
    <p class="before wide">{spaced(w["new_here"]) if lang == "fr" else w["new_here"]} {needed}.</p>
    <!-- /game-header -->"""


def pager(index: int, entries: list[dict], label: str, previous: str, following: str) -> str:
    """Links to the entries before and after one, studies or guides."""
    links = []
    if index > 0:
        e = entries[index - 1]
        links.append(f'      <a rel="prev" href="{e["page"]}"><span>{previous}</span>{e["question"]}</a>')
    if index < len(entries) - 1:
        e = entries[index + 1]
        links.append(f'      <a rel="next" href="{e["page"]}"><span>{following}</span>{e["question"]}</a>')
    return "\n".join(["<!-- pager -->", f'    <nav class="pager" aria-label="{label}">', *links,
                      "    </nav>", "    <!-- /pager -->"])


def guides(lang: str) -> str:
    """The list of the basics, each with the studies it helps to read."""
    w = TEXT[lang]
    helps = spaced(w["helps"]) if lang == "fr" else w["helps"]
    questions = {s["page"]: s["question"] for s in studies(lang)}
    items = []
    for g in localized(GUIDES, lang):
        if len(g["studies"]) == len(STUDIES):
            links = f'<a href="./">{w["all_studies"]}</a>'
        else:
            links = " ".join(f'<a href="{page}">{questions[page]}</a>' for page in g["studies"])
        items.append(f"""      <li>
        <h2><a href="{g["page"]}">{g["question"]}</a></h2>
        <p>{g["short"]}</p>
        <p class="facts">{helps} {links}</p>
      </li>""")
    return "\n".join(["<!-- guides -->", '    <ul class="guides">', *items, "    </ul>", "    <!-- /guides -->"])


def pairings(lang: str) -> str:
    """The home page: a tournament pairings sheet, one board per study."""
    w = TEXT[lang]
    bodies = []
    for group, rows in by_group(lang):
        lines = [f'        <tbody>\n          <tr class="section"><th scope="rowgroup" colspan="6">{group}</th></tr>']
        for board, s in rows:
            lines.append(f"""          <tr>
            <td class="board-no">{board}</td>
            <th scope="row"><a href="{s["page"]}">{s["question"]}</a><span class="answer">{s["short"]}</span></th>
            <td class="res">{s["result"]}</td>
            <td class="black">{s["doubt"]}</td>
            <td class="site">{s["site"]}</td>
            <td class="date">{s["date"]}</td>
          </tr>""")
        lines.append("        </tbody>")
        bodies.append("\n".join(lines))
    heads = "".join(f'<th scope="col">{w[key]}</th>' for key in ("board", "white", "result", "black", "site", "date"))
    return f"""<!-- pairings -->
    <div class="wide">
      <table class="pairings big">
        <caption>{w["caption"].format(n=len(STUDIES))}</caption>
        <thead><tr>{heads}</tr></thead>
{chr(10).join(bodies)}
      </table>
      <p class="legend-results">{w["legend"]}</p>
    </div>
    <!-- /pairings -->"""


def puzzles(lang: str) -> str:
    """The puzzle page: one question per board, and the reader's scoresheet in the margin."""
    w = TEXT[lang]
    heads = "".join(f'<th scope="col">{board}</th>' for board in range(1, len(STUDIES) + 1))
    cells = "".join(f'<td class="result empty" data-page="{s["page"]}"></td>' for s in STUDIES)
    items = []
    for board, s in enumerate(studies(lang), 1):
        buttons = "".join(f'<button type="button" data-guess="{i}">{c}</button>' for i, c in enumerate(s["choices"]))
        facts = w["facts"].format(board=board, sample=s["sample"], site=s["site"], date=s["date"])
        items.append(f"""      <li class="puzzle" data-page="{s["page"]}" data-correct="{s["correct"]}">
        <span class="board-no" aria-hidden="true">{board}</span>
        <div>
          <h2>{s["question"]}</h2>
          <p class="facts">{facts}</p>
          <div class="guesses" role="group" aria-label="{w["your_answer"].format(board=board)}">{buttons}</div>
          <div class="reveal" hidden>
            <p><strong class="verdict"></strong> {s["answer"]}</p>
            <p><a href="{s["page"]}">{w["read"]}</a></p>
          </div>
        </div>
      </li>""")
    return f"""<!-- puzzles -->
    <div class="aside scoresheet puzzle-score" aria-label="{w["scoresheet"]}">
      <table>
        <caption>{w["scoresheet_caption"]}</caption>
        <thead><tr>{heads}</tr></thead>
        <tbody><tr>{cells}</tr></tbody>
      </table>
      <p class="verdict" aria-live="polite">{w["points"].format(n=len(STUDIES))}</p>
      <button type="button" class="pz-reset">{w["again"]}</button>
    </div>
    <ol class="puzzles">
{chr(10).join(items)}
    </ol>
    <!-- /puzzles -->"""


def put(page: str, name: str, block: str, where: str) -> str:
    """Replace a marked block, or insert it after `where` the first time."""
    if BLOCK[name].search(page):
        return BLOCK[name].sub(lambda _: block, page)
    if where not in page:
        raise SystemExit(f"no {name} markers and no place to put them")
    return page.replace(where, f"{where}\n    {block}", 1)


def write_page(name: str, lang: str) -> None:
    path = SITE / TEXT[lang]["folder"] / name
    page = path.read_text(encoding="utf-8")
    page = put(page, "language", language(name, lang), VIEWPORT)
    page = put(page, "studies-menu", header(name, lang), "</header>")
    study = next((i for i, s in enumerate(STUDIES) if s["page"] == name), None)
    if study is not None:
        page = put(page, "game-header", game_header(study + 1, lang), '<main class="page">')
        w = TEXT[lang]
        page = put(page, "pager", pager(study, studies(lang), w["more"], w["previous"], w["next"]), "<!-- pager-place -->")
    guide = next((i for i, g in enumerate(GUIDES) if g["page"] == name), None)
    if guide is not None:
        w = TEXT[lang]
        block = pager(guide, localized(GUIDES, lang), w["more_basics"], w["previous_guide"], w["next_guide"])
        page = put(page, "pager", block, "<!-- pager-place -->")
    if name == "basics.html":
        page = put(page, "guides", guides(lang), "<!-- guides-place -->")
    if name == "index.html":
        page = put(page, "pairings", pairings(lang), "<!-- pairings-place -->")
    if name == "puzzle.html":
        page = put(page, "puzzles", puzzles(lang), "<!-- puzzles-place -->")
    up = "" if lang == "en" else "../"
    script = SCRIPT.format(up=up)
    if script not in page:
        style = f'  <link rel="stylesheet" href="{up}assets/css/site.css">'
        page = page.replace(style, f"{style}\n  {script}", 1)
    path.write_text(page, encoding="utf-8")
    print(f"wrote {path.relative_to(SITE)}")


def main() -> None:
    for lang in TEXT:
        for name in ["index.html", "puzzle.html", "basics.html", *(e["page"] for e in GUIDES + STUDIES)]:
            write_page(name, lang)


if __name__ == "__main__":
    main()
