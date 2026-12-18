# Greenhouse Gambit

[![competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/mikeytenji/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/mikeytenji/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A botanical card duel in a bright glasshouse. You are the head gardener; the
Blight Keeper wants your beds. Plant seeds in three beds, grow them through
sprout to bloom, and win lanes against the plant facing yours.

**Win** by reaching **8 blooms** first, or by withering the Keeper to **0 hearts**.

## How to play

- Pick a card from your hand (click, or keys **1-5**), pick an empty bed
  (click, or **A/D** / arrow keys), press **Enter** to plant. Cards cost
  sun-drops; energy refills and grows each round.
- Plants grow **seed → sprout → bloom** on your following turns. A blooming
  plant contests its bed: higher power scores a bloom and deals hearts damage.
- Four suits, told apart by colour **and** shape: **Sun** (gold circle),
  **Rain** (blue drop), **Soil** (brown triangle), **Pollinator** (pink hexagon).
  Each suit has its own trick — Sun leaps in sunny weather, Rain draws on bloom,
  Soil is shielded from Blight, Pollinator heals on bloom.
- The **season forecast** favours one suit for +2 power each round, and the next
  season is always shown. Plan seeds for the weather coming.
- The Keeper's **intent** (Blight, Frost, Drought, Swarm) is telegraphed every
  round with the suit that counters it. Keep that suit planted and it fizzles.
- Combos: **Pair** (two beds, same suit, +2 each), **Sequence** (bed values
  run consecutively, +3 to all), **Full Spectrum** (plant all four suits in a
  row, +1 bloom), **Bloom Chain** (two blooms in one turn, +1 bloom and heart).
- Every third round, draft **1 of 3** greenhouse rewards. Three difficulties:
  Sprout, Gardener, Blight Lord. **Space** ends the turn, **H** is help,
  **R** is a rematch.

## Run it

Static files, no build step, no network: serve `game/` with any static server,
or `node serve.ts` and open http://localhost:8080. Hand-in: `node main.ts`
copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` (set `MAKEFUN_OUTPUT_DIR` outside the grader).
