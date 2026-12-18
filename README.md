# emberfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/WyxVico/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/WyxVico/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

**Emberfall Duels** — 20 illustrated cards, 3 decks, 4 elements, 10 keywords,
3 difficulties, one telegraphed AI rival: a complete three-lane card duel
against Captain Mara,
played offline in a desktop browser from static files. Pick one of three
decks (▲ Ember Rush, ● Tide Control, ✿ Grove Growth, with ✦ Star cards as
wild spice), mulligan your opening hand, then fight across the West, Centre
and East lanes: creatures strike the creature opposite them, or Mara herself
through an open lane — unless a **Guard** stands, who steps in instead.

Twenty original cards with hand-drawn SVG art, readable costs, attack/health
and keyword badges (Swift, Guard, Shield, Thorns, Drain, Splash, Grow,
Frozen, Draw, Mend). The twist is **Resonance**: the second card of one
element each turn costs 1 less, so hands sequence into combos. Mara is a
real opponent — she takes lethal, removes your biggest threat, blocks your
ready lanes, trades favourably and chains her own Resonance — and her
**intent line** telegraphs her plan so you can counter it. Three
difficulties, a running match score, star-rated victory and defeat screens
with duel statistics, a live duel log, floating damage, lunging attacks,
confetti, synthesized WebAudio sounds and music, and full keyboard play
(1–7 pick a card, Q/W/E choose a lane, Space ends the turn, H help, M mute,
R restart) plus mouse and touch. No libraries, no network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
# hand the entry in (copies game/ + screenshots/ and writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are deterministic states of the real game:
`game/index.html?shot=play`, `?shot=title`, `?shot=win`, `?shot=loss`
(see `shots.json`).

## Layout

- `game/index.html` — table, title, mulligan, help and end screens
- `game/css/style.css` — lantern-lit felt, cards, lanes, overlays, effects
- `game/src/cards.js` — the 20-card pool, decks, and per-card SVG art
- `game/src/state.js` — rules: energy, Resonance, combat, keywords, fatigue
- `game/src/ai.js` — Captain Mara's decision-making, one action at a time
- `game/src/render.js` — draws heroes, hands, lanes, log and screens
- `game/src/audio.js` — synthesized sounds and music, no audio files
- `game/src/main.js` — input, animated turn loop, effects, screenshot states

MIT licensed.
