# LAKON | One Card, Two Shadows

![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Gemmahadi/lakon-one-card-two-shadows-main/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Gemmahadi/lakon-one-card-two-shadows-main/reward.svg)

A wayang roguelike deckbuilder for the [make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

One card, two shadows. Every card in your deck reads two ways:
**TERANG** (the blencong lamp pulled near the kelir screen, shadows
sharp and small) and **BAYANG** (lamp pushed far, shadows huge and
wild). Once per turn you may move the lamp — and every card in your
hand, plus the enemy's intent, re-reads itself instantly.

- 8 dual-effect cards: strike/block, draw/burn, heal/poison and more
- 4 shadow-players with lamp-dependent intents, always telegraphed
- Final boss **Bayangan Dalang** copies your last played card under
  the lamp as it stands — win by feeding it the wrong card
- 3 acts of branching rooms, card draft after every fight
- Mouse + keyboard (1–9 play, L lamp, E end turn, R restart)
- Static offline game in `game/`, no network, no build step

## Run

Serve `game/` with any static server and open `index.html`, or:

```sh
python3 -m http.server --directory game
```

Headless proof of the rules (win, lose, draft, branching, boss copy):

```sh
node verify.mjs
```

Hand-in (writes `out/dossier.json` via the kit's `buildDossier`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original names, art (CSS light + emoji silhouettes)
and design; inspired by Indonesian wayang kulit shadow theatre.
