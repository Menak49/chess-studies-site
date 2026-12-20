"""Write the studies list into every page: the header, the pairings, the game
header of each study, the previous/next links and the quiz.

The list of studies lives here and only here. To add a study: write its page,
add one entry to STUDIES, then run

    python tools/nav.py

Every page exists twice: in English at the root, in French in fr/. The texts of
both are here, the French of a study under its fr key.

Each page holds generated blocks between marker comments:
  <!-- language -->      the other language of the page, and the script that picks one (every page)
  <!-- studies-menu -->  the search, the header links and the dialog (every page)
  <!-- game-header -->   the seven tags of the study, as on a scoresheet (study pages)
  <!-- pager -->         previous and next study (study pages)
  <!-- pairings -->      the pairings sheet (home page)
  <!-- guides -->        the list of the basics (basics page)
  <!-- quiz -->          the questions and the scoresheet (quiz page)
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
#: short is the answer in a line. sample, site and date are the study's data.
#: doubt is the best objection to the answer, from the study's "How to read it".
STUDIES = [
    dict(page="opening-traps.html", group="How people play",
         question="Do players learn opening traps?", result="½-½",
         short="Yes, when a video makes a trap famous. Traps nobody made famous barely moved.",
         sample="Eleven traps", site="Lichess and chess.com", date="2018 to 2025",
         doubt="A falling rate is not proof of learning: the players changed too.",
         fr=dict(
             question="Les joueurs apprennent-ils les pièges d'ouverture ?",
             short="Oui, quand une vidéo rend un piège célèbre. Les autres pièges n'ont presque pas bougé.",
             sample="Onze pièges", site="Lichess et chess.com", date="2018 à 2025",
             doubt="Un taux qui baisse ne prouve pas un apprentissage : les joueurs ont changé aussi.")),
    dict(page="tilt.html", group="How people play",
         question="Is the game after a loss worse?", result="1-0",
         short="Yes, by about 9 rating points, and 16 after three losses in a row.",
         sample="972 players, 5 million games", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="It may be a lift after a win as much as a drop after a loss.",
         fr=dict(
             question="Joue-t-on moins bien après une défaite ?",
             short="Oui, d'environ 9 points de classement, et 16 après trois défaites de suite.",
             sample="972 joueurs, 5 millions de parties", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="C'est peut-être un élan après une victoire autant qu'une baisse après une défaite.")),
    dict(page="rust.html", group="How people play",
         question="Do chess players get rusty?", result="1-0",
         short="Yes, after a month or more away: about 28 points in the first ten games. A first sample showed none.",
         sample="1,440 breaks of a month or more", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="Players who never came back are missing.",
         fr=dict(
             question="Revient-on moins fort après un mois sans jouer ?",
             short="Oui, après un mois d'absence ou plus : environ 28 points sur les dix premières parties. Un premier échantillon ne montrait rien.",
             sample="1 440 pauses d'un mois ou plus", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="Les joueurs qui ne sont jamais revenus manquent.")),
    dict(page="rating-peaks.html", group="How people play",
         question="Is a rating peak real?", result="½-½",
         short="Partly: a third of what rises above the player's usual level lasts, but the engine sees no better moves.",
         sample="5,552 climbs by 787 players", site="chess.com", date="Nov 2024 to Oct 2026",
         doubt="Only players still active in 2026 were followed, so climbs may look more lasting than they are.",
         fr=dict(
             question="Un pic de classement Elo est-il réel ?",
             short="En partie : un tiers de ce qui dépasse le niveau habituel du joueur dure, mais le moteur ne voit pas de meilleurs coups.",
             sample="5 552 montées de 787 joueurs", site="chess.com", date="Nov. 2024 à oct. 2026",
             doubt="Seuls des joueurs encore actifs en 2026 ont été suivis : les montées peuvent sembler plus durables qu'elles ne le sont.")),
    dict(page="rating-gaps.html", group="How ratings work",
         question="Is a rating gap worth what the sites say?", result="0-1",
         short="No. The favourite scores less than the gap predicts, on both sites.",
         sample="32 million Lichess and 6 million chess.com games", site="Lichess and chess.com", date="2014 to 2026",
         doubt="The cause is not established: noisy ratings explain only part of it.",
         fr=dict(
             question="Un écart de classement vaut-il ce que disent les sites ?",
             short="Non. Le favori marque moins que l'écart ne le prévoit, sur les deux sites.",
             sample="32 millions de parties Lichess et 6 millions chess.com", site="Lichess et chess.com", date="2014 à 2026",
             doubt="La cause n'est pas établie : le bruit des classements n'en explique qu'une partie.")),
    dict(page="cheaters.html", group="How ratings work",
         question="What do cheaters cost honest players?", result="0-1",
         short="Almost no rating: about half a point at any moment.",
         sample="648 players, every game of the month", site="Lichess and chess.com", date="July 2026",
         doubt="Only the cheaters who were caught are counted.",
         fr=dict(
             question="Que coûtent les tricheurs aux joueurs honnêtes ?",
             short="Presque rien au classement : environ un demi-point à tout moment.",
             sample="648 joueurs, toutes leurs parties du mois", site="Lichess et chess.com", date="Juillet 2026",
             doubt="Seuls les tricheurs qui se sont fait prendre sont comptés.")),
    dict(page="rating-inflation.html", group="How ratings work",
         question="Do the sites hand out more points in some years?", result="½-½",
         short="chess.com does not. Lichess adds a little to every win, by hand.",
         sample="36.7 million Lichess games, 12.1 million chess.com rating changes", site="Lichess and chess.com", date="2014 to 2026",
         doubt="Lichess does not publish its past settings: they are measured from the games.",
         fr=dict(
             question="Les sites donnent-ils plus de points certaines années ?",
             short="chess.com, non. Lichess ajoute un peu à chaque victoire, à la main.",
             sample="36,7 millions de parties Lichess, 12,1 millions de variations chess.com", site="Lichess et chess.com", date="2014 à 2026",
             doubt="Lichess ne publie pas ses anciens réglages : ils sont mesurés dans les parties.")),
    dict(page="rating-drift.html", group="How ratings work",
         question="Is a 1500 today worth a 1500 in 2014?", result="1-0",
         short="As far as the moves can tell, yes.",
         sample="19,127 games re-scored with Stockfish", site="Lichess and chess.com", date="2014 to 2026",
         doubt="Accuracy is not strength: the style of play may have changed.",
         fr=dict(
             question="Un 1500 d'aujourd'hui vaut-il un 1500 de 2014 ?",
             short="Autant que les coups permettent d'en juger, oui.",
             sample="19 127 parties réévaluées par Stockfish", site="Lichess et chess.com", date="2014 à 2026",
             doubt="La précision n'est pas la force : le style de jeu a pu changer.")),
]

#: The quiz, by study. Its readers have not read the study: context gives them
#: what they need to understand the question, reveal explains the answer in plain
#: words. correct is the index of the right choice. Keep the choices alike in length
#: and tone, so the wording does not give the answer away.
QUIZ = {
    "opening-traps.html": dict(
        correct=1,
        en=dict(
            ask="Do players learn opening traps?",
            context="An opening trap is a position early in the game where the natural move loses. We followed eleven of them from 2018 to 2025. How many catch far fewer players today?",
            choices=["Almost all opening traps", "A few opening traps", "No opening trap"],
            reveal="A few: the ones a video made famous. After Eric Rosen's video on the Stafford Gambit, players rated 1200 to 1999 fell for it about half as often. Most traps without a video catch about as many players as before."),
        fr=dict(
            ask="Les joueurs apprennent-ils les pièges d'ouverture ?",
            context="Un piège d'ouverture est une position du début de partie où le coup qui paraît naturel fait perdre. Nous en avons suivi onze, de 2018 à 2025. Dans combien tombe-t-on nettement moins souvent aujourd'hui ?",
            choices=["Presque tous les pièges d'ouverture", "Quelques pièges d'ouverture", "Aucun piège d'ouverture"],
            reveal="Quelques-uns : ceux qu'une vidéo a rendus célèbres. Après la vidéo d'Eric Rosen sur le gambit Stafford, les joueurs classés de 1200 à 1999 y sont tombés environ deux fois moins souvent. La plupart des pièges sans vidéo attrapent à peu près autant de joueurs qu'avant.")),
    "tilt.html": dict(
        correct=0,
        en=dict(
            ask="Is the game after a loss worse?",
            context="You have just lost and you start another game right away. This is not about the points the loss cost you, but about how well you play the next game.",
            choices=["Yes, by about 10 rating points", "Yes, by about 50 rating points", "No, it goes as well as any other"],
            reveal="Yes, a little. Right after a loss, people play slightly worse than right after a win. The difference in level is worth about 9 rating points, or roughly one more loss every 100 games. After three losses in a row, it reaches 16 points. Waiting a few minutes does not help, but a break of a few hours removes almost all of it."),
        fr=dict(
            ask="Joue-t-on moins bien après une défaite ?",
            context="Vous venez de perdre et vous relancez une partie aussitôt. On ne parle pas des points que cette défaite vous a coûtés, mais de votre niveau de jeu dans la partie suivante.",
            choices=["Oui, d'environ 10 points de classement", "Oui, d'environ 50 points de classement", "Non, on joue aussi bien que d'habitude"],
            reveal="Oui, un peu. Juste après une défaite, on joue légèrement moins bien que juste après une victoire. La différence de niveau équivaut à environ 9 points de classement, soit à peu près une défaite de plus toutes les 100 parties. Après trois défaites de suite, elle atteint 16 points. Attendre quelques minutes n'aide pas, mais une pause de quelques heures efface presque tout.")),
    "rust.html": dict(
        correct=2,
        en=dict(
            ask="Do players come back weaker after a month without chess?",
            context="We followed players who came back after at least a month without a single game.",
            choices=["No, they are back at their level from the first game", "Yes, but they are back at their level in about ten games", "Yes, and it still shows after fifty games"],
            reveal="Yes. In their first ten games, they play as if they were rated 28 points lower, which is about 4 more losses in 100 games. Between the 50th and the 100th game, they are still 17 points short."),
        fr=dict(
            ask="Revient-on moins fort après un mois sans jouer ?",
            context="Nous avons suivi des joueurs revenus après au moins un mois sans aucune partie.",
            choices=["Non, ils retrouvent leur niveau dès la première partie", "Oui, mais ils le retrouvent en une dizaine de parties", "Oui, et cela se sent encore après cinquante parties"],
            reveal="Oui. Pendant les dix premières parties, ils jouent comme s'ils avaient 28 points de classement de moins, soit environ 4 défaites de plus sur 100 parties. Entre la 50e et la 100e partie, il leur manque encore 17 points.")),
    "rating-peaks.html": dict(
        correct=1,
        en=dict(
            ask="Is an Elo rating peak real?",
            context="A player gains 200 points in a month. Where do they stand one to three months later?",
            choices=["Still almost as high", "Lower, but above their old level", "Back at their old level"],
            reveal="Partly. Take a player who is usually around 1500. After a bad run they drop to 1420, then climb to 1620: 200 points gained. But the first 80 only brought them back to their usual level. One to three months later, they are about 45 points ahead of similar players who had no such climb. So they did improve, but by 45 points, not 200."),
        fr=dict(
            ask="Un pic de classement Elo est-il réel ?",
            context="Un joueur gagne 200 points en un mois. Où en est-il un à trois mois plus tard ?",
            choices=["Il est resté presque aussi haut", "Il est redescendu, mais reste au-dessus de son niveau d'avant", "Il est revenu à son niveau d'avant"],
            reveal="En partie. Prenons un joueur habituellement autour de 1500. Après une mauvaise passe, il tombe à 1420, puis il monte à 1620 : 200 points gagnés. Mais les 80 premiers l'ont seulement ramené à son niveau habituel. Un à trois mois plus tard, il a environ 45 points d'avance sur des joueurs semblables qui n'ont pas fait cette montée. Il a donc bien progressé, mais de 45 points, pas de 200.")),
    "rating-gaps.html": dict(
        correct=2,
        en=dict(
            ask="Does the higher-rated player win as often as predicted?",
            context="The rating gap between two players is used to predict the result. With 300 to 400 points more than their opponent, the favourite should score 88% (a win counts 1, a draw a half).",
            choices=["Yes, they score about what is predicted", "No, they score more than predicted", "No, they score less than predicted"],
            reveal="No. With that gap, the favourite scores 82% on Lichess and 71% on chess.com, instead of 88%. The same happens at every gap, so playing stronger opponents tends to help your rating: you lose more often, but on average you score more than predicted, and that is what makes a rating go up."),
        fr=dict(
            ask="Le joueur le mieux classé gagne-t-il aussi souvent que prévu ?",
            context="L'écart de classement entre deux joueurs sert à prévoir le résultat. Avec 300 à 400 points de plus que son adversaire, le favori devrait marquer 88 % des points (une victoire compte 1, une nulle un demi).",
            choices=["Oui, il marque à peu près ce qui est prévu", "Non, il marque plus que prévu", "Non, il marque moins que prévu"],
            reveal="Non. Avec cet écart, le favori marque 82 % des points sur Lichess et 71 % sur chess.com, au lieu de 88 %. C'est pareil pour tous les écarts. Affronter plus fort que soi est donc plutôt avantageux pour le classement : on perd plus souvent, mais on marque en moyenne plus que prévu, et c'est ce qui fait monter un classement.")),
    "cheaters.html": dict(
        correct=0,
        en=dict(
            ask="How many rating points do cheaters cost honest players?",
            context="Most regular players meet at least one cheater a month. How much lower is their rating because of it?",
            choices=["Less than 1 point", "About 5 points", "About 20 points"],
            reveal="Almost nothing. You lose points to a cheater, and the sites give few of them back. But once your rating is a little too low, you win a little more than predicted, and it climbs back. On average, about half a point is missing."),
        fr=dict(
            ask="Combien de points de classement les tricheurs font-ils perdre aux joueurs honnêtes ?",
            context="La plupart des joueurs réguliers croisent au moins un tricheur par mois. De combien leur classement est-il plus bas à cause d'eux ?",
            choices=["Moins de 1 point", "Environ 5 points", "Environ 20 points"],
            reveal="Presque rien. On perd des points contre un tricheur, et les sites en rendent peu. Mais avec un classement un peu trop bas, on gagne ensuite un peu plus que prévu, et il remonte. En moyenne, il manque environ un demi-point.")),
    "rating-inflation.html": dict(
        correct=2,
        en=dict(
            ask="Do the sites add extra points to every win?",
            context="Normally, the winner takes the loser's points: one gains 8, the other loses 8. But a site can give the winner a little more than the loser loses, to push everyone's rating up. Which ones do it?",
            choices=["Both sites", "Only chess.com", "Only Lichess"],
            reveal="Only Lichess. The winner gets a small bonus, changed several times: up to 7% in rapid from 2019 to 2021, between 0.4% and 1.5% today. It is not enough to lift everyone, because new players start at 1500 and lose many points. On chess.com, the winner gains what the loser loses, with the same rule for twelve years."),
        fr=dict(
            ask="Les sites ajoutent-ils des points en plus à chaque victoire ?",
            context="Normalement, le gagnant prend les points du perdant : l'un gagne 8 points, l'autre en perd 8. Mais un site peut donner au gagnant un peu plus que ce que perd son adversaire, pour faire monter tout le monde. Lesquels le font ?",
            choices=["Les deux sites", "Seulement chess.com", "Seulement Lichess"],
            reveal="Seulement Lichess. Le gagnant y reçoit un petit bonus, modifié plusieurs fois : jusqu'à 7 % en rapide de 2019 à 2021, entre 0,4 % et 1,5 % aujourd'hui. Cela ne suffit pas à faire monter tout le monde, car les nouveaux commencent à 1500 et perdent beaucoup de points. Sur chess.com, le gagnant reçoit ce que perd son adversaire, avec la même règle depuis douze ans.")),
    "rating-drift.html": dict(
        correct=2,
        en=dict(
            ask="Is a player rated 1500 today as strong as a 1500 in 2014?",
            context="A chess program graded the moves of 19,000 games played from 2014 to 2026.",
            choices=["No, they play worse", "No, they play better", "Yes, they play equally well"],
            reveal="Yes, judging by the quality of the moves. When we compare games played with the same thinking time, nothing has visibly changed in twelve years."),
        fr=dict(
            ask="Un joueur classé 1500 aujourd'hui est-il aussi fort qu'un 1500 de 2014 ?",
            context="Un programme d'échecs a noté les coups de 19 000 parties jouées de 2014 à 2026.",
            choices=["Non, il joue moins bien", "Non, il joue mieux", "Oui, il joue aussi bien"],
            reveal="Oui, d'après la qualité des coups. Quand on compare des parties jouées avec le même temps de réflexion, rien n'a changé de façon visible en douze ans.")),
}

#: The pages of the basics, in reading order. name is how a study links to it,
#: studies the pages it helps to read, empty for a page about all of them.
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
    dict(page="basics-studies.html", name="how the studies were made", question="How were these studies made?",
         short="Where the games come from, who was chosen, what each study compares, and how the results were checked.",
         studies=[],
         fr=dict(name="comment les études sont faites", question="Comment ces études sont-elles faites ?",
                 short="D'où viennent les parties, qui a été choisi, ce que chaque étude compare, et comment les résultats ont été vérifiés.")),
]

#: The words around the studies, by language.
TEXT = {
    "en": dict(
        folder="", groups=GROUPS,
        legend="1-0 the answer is yes, 0-1 it is no, ½-½ it depends.",
        site_menu="Site", quiz="Quiz", studies="Studies", basics="The basics", other_language="Français",
        new_here="New to this? Read first:", helps="Helps with:", all_studies="every study", more_basics="More basics",
        previous_guide="Previous", next_guide="Next",
        close="Close", search="Search", find="Search the studies and the basics", find_hint="tilt, rating, Lichess",
        not_found="No page matches these words. Try a site, a year or a word from a question.",
        full_pairings="The full pairings",
        board="Board", question="Question", result="Result", white="White, the question",
        black="Black, the objection", site="Site", date="Date", games="Games",
        as_a_game="The study as a game", more="More studies", previous="Previous board", next="Next board",
        caption="Pairings, {n} boards",
        your_answer="Your answer in round {board}", round="Round", read="Read the study", facts="Round {board}. {sample}, {site}, {date}.",
        scoresheet="Your scoresheet", scoresheet_caption="Your scoresheet, one column per round",
        points="You have <strong data-points>0</strong> of {n} points.", again="Start again",
        final="Final result", final_caption="Final standings", place="Place", player="Player", score="Points",
    ),
    "fr": dict(
        folder="fr/", groups=["Comment on joue", "Comment marchent les classements"],
        legend="1-0 la réponse est oui, 0-1 c'est non, ½-½ ça dépend.",
        site_menu="Site", quiz="Quiz", studies="Études", basics="Les bases", other_language="English",
        new_here="Vous débutez ? À lire d'abord :", helps="Utile pour :", all_studies="toutes les études", more_basics="Autres bases",
        previous_guide="Précédent", next_guide="Suivant",
        close="Fermer", search="Rechercher", find="Rechercher dans les études et les bases", find_hint="tilt, classement, Lichess",
        not_found="Aucune page ne contient ces mots. Essayez un site, une année ou un mot d'une question.",
        full_pairings="Tous les appariements",
        board="Échiquier", question="Question", result="Résultat", white="Blancs, la question",
        black="Noirs, l'objection", site="Site", date="Date", games="Parties",
        as_a_game="L'étude comme une partie", more="Autres études", previous="Échiquier précédent", next="Échiquier suivant",
        caption="Appariements, {n} échiquiers",
        your_answer="Votre réponse à la ronde {board}", round="Ronde", read="Lire l'étude", facts="Ronde {board}. {sample}, {site}, {date}.",
        scoresheet="Votre feuille de partie", scoresheet_caption="Votre feuille de partie, une colonne par ronde",
        points="Votre score : <strong data-points>0</strong> sur {n}.", again="Recommencer",
        final="Résultat final", final_caption="Classement final", place="Place", player="Joueur", score="Points",
    ),
}

BLOCK = {name: re.compile(rf"<!-- {name} -->.*?<!-- /{name} -->", re.S)
         for name in ("language", "studies-menu", "game-header", "pager", "pairings", "quiz", "guides")}
LENS = ('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" '
        'stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>')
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
    """The search button, the header links, and the dialog that searches every page."""
    w = TEXT[lang]
    quiz_mark = ' aria-current="page"' if page == "quiz.html" else ""
    studies_mark = ' aria-current="page"' if page == "index.html" else ""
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
    lines = [f'          <tbody>\n            <tr class="section"><th scope="rowgroup" colspan="3">{w["basics"]}</th></tr>']
    for g in localized(GUIDES, lang):
        mark = ' aria-current="page"' if g["page"] == page else ""
        row_class = ' class="current"' if mark else ""
        words = " ".join((g["question"], w["basics"], g["short"])).lower()
        lines.append(f'            <tr{row_class} data-search="{esc(words)}">'
                     f'<td></td><td><a href="{g["page"]}"{mark}>{g["question"]}</a></td><td></td></tr>')
    lines.append("          </tbody>")
    bodies.append("\n".join(lines))
    return f"""<!-- studies-menu -->
    <button type="button" class="search-button" data-search-button aria-haspopup="dialog"><span>{w["search"]}</span>{LENS}</button>
    <nav class="head-links" aria-label="{w["site_menu"]}">
      <a href="{other_page}" lang="{other}" hreflang="{other}" data-language="{other}">{w["other_language"]}</a>
      <a href="./#studies"{studies_mark}>{w["studies"]}</a>
      <a href="basics.html"{basics_mark}>{w["basics"]}</a>
      <a href="quiz.html"{quiz_mark}>{w["quiz"]}</a>
    </nav>
    <dialog class="boards" aria-label="{w["search"]}">
      <div class="boards-top">
        <label class="find">{w["find"]} <input type="search" placeholder="{w["find_hint"]}"></label>
        <button type="button" class="close">{w["close"]}</button>
      </div>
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
        facts = f'\n        <p class="facts">{helps} {links}</p>' if links else ""
        items.append(f"""      <li>
        <h2><a href="{g["page"]}">{g["question"]}</a></h2>
        <p>{g["short"]}</p>{facts}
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
    <div class="wide" id="studies">
      <table class="pairings big">
        <caption>{w["caption"].format(n=len(STUDIES))}</caption>
        <thead><tr>{heads}</tr></thead>
{chr(10).join(bodies)}
      </table>
      <p class="legend-results">{w["legend"]}</p>
    </div>
    <!-- /pairings -->"""


def quiz(lang: str) -> str:
    """The quiz page: one question per board, and the reader's scoresheet in the margin."""
    w = TEXT[lang]
    heads = "".join(f'<th scope="col">{board}</th>' for board in range(1, len(STUDIES) + 1))
    cells = "".join(f'<td class="result empty" data-page="{s["page"]}"></td>' for s in STUDIES)
    items = []
    for board, s in enumerate(studies(lang), 1):
        entry = QUIZ[s["page"]]
        p = entry[lang]
        if lang == "fr":
            p = {key: spaced(value) for key, value in p.items()}
        buttons = "".join(f'<button type="button" data-guess="{i}">{c}</button>' for i, c in enumerate(p["choices"]))
        facts = w["facts"].format(board=board, sample=s["sample"], site=s["site"], date=s["date"])
        items.append(f"""      <li class="quiz-question" data-page="{s["page"]}" data-correct="{entry["correct"]}">
        <span class="board-no"><small>{w["round"]}</small> {board}</span>
        <div>
          <h2>{p["ask"]}</h2>
          <p class="context">{p["context"]}</p>
          <div class="guesses" role="group" aria-label="{w["your_answer"].format(board=board)}">{buttons}</div>
          <div class="reveal" hidden>
            <p><strong class="verdict"></strong> {p["reveal"]}</p>
            <p class="facts">{facts}</p>
            <p><a href="{s["page"]}">{w["read"]}</a></p>
          </div>
        </div>
      </li>""")
    return f"""<!-- quiz -->
    <div class="aside scoresheet quiz-score" aria-label="{w["scoresheet"]}">
      <table>
        <caption>{w["scoresheet_caption"]}</caption>
        <thead><tr>{heads}</tr></thead>
        <tbody><tr>{cells}</tr></tbody>
      </table>
      <p class="verdict" aria-live="polite">{w["points"].format(n=len(STUDIES))}</p>
      <button type="button" class="pz-reset">{w["again"]}</button>
    </div>
    <ol class="quiz">
{chr(10).join(items)}
    </ol>
    <div aria-live="polite">
      <section class="final" aria-label="{w["final"]}" hidden>
        <h2></h2>
        <p class="final-text"></p>
        <div class="scoresheet">
          <table>
            <caption>{w["final_caption"]}</caption>
            <thead><tr><th scope="col">{w["place"]}</th><th scope="col">{w["player"]}</th><th scope="col">{w["score"]}</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <p class="final-performance"></p>
        <p class="final-missed"></p>
        <button type="button" class="pz-reset">{w["again"]}</button>
      </section>
    </div>
    <!-- /quiz -->"""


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
    if name == "quiz.html":
        page = put(page, "quiz", quiz(lang), "<!-- quiz-place -->")
    up = "" if lang == "en" else "../"
    script = SCRIPT.format(up=up)
    if script not in page:
        style = f'  <link rel="stylesheet" href="{up}assets/css/site.css">'
        page = page.replace(style, f"{style}\n  {script}", 1)
    path.write_text(page, encoding="utf-8")
    print(f"wrote {path.relative_to(SITE)}")


def main() -> None:
    for lang in TEXT:
        for name in ["index.html", "quiz.html", "basics.html", *(e["page"] for e in GUIDES + STUDIES)]:
            write_page(name, lang)


if __name__ == "__main__":
    main()
