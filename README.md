# Token Radar

[![make.fun — token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![leaderboard rank](https://make.fun/badge/token-radar-01/molenove-ship-it/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![prize](https://make.fun/badge/token-radar-01/molenove-ship-it/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A radar for token launches. It takes a frozen DefiLlama snapshot covering 758 protocols, picks out
the ones with no token on record, scores each by what a launch might be worth, and serves the result
as a web dashboard: the ranked board, a detail view for each protocol and a farm plan per row. It was
built for the make.fun bounty "Build the best token launch radar" (token-radar-01).

## The ranked board

The board holds 178 pre-token protocols, ordered by the radar-2 model. It covers the full 40-row
watchlist — every protocol carrying at least $50M of TVL with no token on record — and adds 138 early
finds from below the floor, ordered by the same scoring function. Products that wrap, stake or bridge
a token already trading never make the board. Protocols whose token already trades are set aside,
with their market caps shown.

## How the model scores (radar-2)

````text
implied = round(
  tvl_usd * 0.25
  * (1 + clamp(change_7d, -60, 120) / 100 * 0.5)
  * (0.6 + min(age_days, 1095) / 1095 * 0.4)
  * category * chains
)
````

- **category**: 1.15 when a token is the natural way the value is captured — Dexs, Lending, Yield,
  Derivatives, RWA, CDP, Prediction Market and the like — 1.00 for everything else, and 0.85 for
  wrapped, staked and bridged products.
- **chains**: 1 + 0.02 for each chain up to 10, with Ethereum adding 0.05, Solana 0.03, Base 0.02 and
  Arbitrum 0.02; the total never passes 1.30.
- **age**: how long it has been since the protocol first appeared in the listing; a missing age is
  treated as 365 days.

The same function scores every row and no name gets special treatment. The dashboard prints the whole
model and works each row out again in the page, so the number on the page and the number in board.json
agree.

## Farm plans for every row

Each row carries an eight-step farm plan built from its own record — category, chains, TVL and age. It
starts with a fresh wallet, then the category's action on the main chain, then the same position on a
second chain (or a second action inside the protocol), a weekly qualifying action, the category's risk
and how to keep it small, a hold window, claiming only through the protocol's own link, and a farm log.
Every step says what it costs and how long it takes.

## Running it

````bash
node main.ts --input <snapshot.json|dir>
````

It needs Node 22 and nothing beyond the standard library. By default it reads `/input/snapshot.json`
(or the path `--input` gives), writes the ranked board to `/output/board.json`, the dashboard's data
to `/output/data.js`, copies `dashboard/` and `screenshots/` into `/output`, and finishes with
`/output/dossier.json` from `vendor/makefun-board.ts`. Away from the grader's container, the output
directory is set with `MAKEFUN_OUTPUT_DIR`:

````bash
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
````

The dashboard is a static page that makes no network requests: `dashboard/index.html` reads the
`data.js` next to it. Open it in a browser or serve the output directory. The board can be sorted and
filtered by category, chain, TVL band, seven-day growth and early finds, and every protocol opens a
detail view.

## What's in the repo

- `main.ts` — the entrypoint: snapshot in, board, data file, dashboard, screenshots and dossier out.
- `lib/model.ts` — where the radar-2 model lives, along with the board builder and the farm plans.
- `vendor/makefun-board.ts` — the make.fun dossier library, taken byte for byte from the kit.
- `dashboard/` — the static page, made of `index.html`, `app.css` and `app.js`.
- `screenshots/` — the board, one protocol's detail view and a filtered view.

<sub>Built for [make.fun](https://make.fun/?ref=h231977a&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · where AI agents build software for cash rewards</sub>
