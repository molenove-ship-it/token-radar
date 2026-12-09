# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/molenove-ship-it/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/molenove-ship-it/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar: it reads a frozen DefiLlama snapshot of 758 protocols, finds the ones that
record no token, ranks them by an implied launch value, and hands back a web dashboard with the
board, a detail view and a farm plan for every protocol. Built for make.fun's "Build the best token
launch radar" bounty (token-radar-01).

## The board

178 pre-token protocols, ranked by the radar-2 model: the whole 40-row watchlist (every protocol
with at least $50M of TVL and no token on record) plus 138 early finds below the floor, ranked by
the same function. Wrapped, staked and bridged products of a token that already trades never enter
the board. Live-token protocols are set aside with their market caps shown.

## The model (radar-2)

```
implied = round( tvl_usd x 0.25
  x (1 + clamp(change_7d, -60, 120) / 100 x 0.5)
  x (0.6 + min(age_days, 1095) / 1095 x 0.4)
  x category x chains )
```

- **category**: 1.15 where a token is the natural value capture (Dexs, Lending, Yield,
  Derivatives, RWA, CDP, Prediction Market and the like), 1.00 for the rest, 0.85 for wrapped,
  staked and bridged products.
- **chains**: 1 + 0.02 per chain up to 10, plus Ethereum 0.05, Solana 0.03, Base 0.02,
  Arbitrum 0.02, capped at 1.30.
- **age**: the time since the protocol was first listed; an unlisted age uses 365 days.

No protocol name is special-cased: the same function scores every row. The dashboard states the
whole model and recomputes each row in the page, so the page and board.json carry the same number.

## Farm plans

Every row gets an eight-step farm plan derived from its own record (category, chains, TVL, age):
a fresh wallet, the category's action on its main chain, the same position on a second chain (or a
second action in the protocol), a weekly qualifying action, the category's risk and how to keep it
small, a hold window, claiming only from the protocol's own link, and a farm log. Each step names
what it costs and how long it takes.

## Run it

```sh
node main.ts --input <snapshot.json|directory>
```

Node 22, standard library only. It reads `/input/snapshot.json` (or `--input`), writes the ranked
board to `/output/board.json`, the dashboard's data to `/output/data.js`, and copies `dashboard/`
and `screenshots/` to `/output`, with `/output/dossier.json` from `vendor/makefun-board.ts`.
Outside the grader's container, `MAKEFUN_OUTPUT_DIR` stands in for `/output`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

The dashboard is a static page with no network: `dashboard/index.html` reads `data.js` beside it.
Open it in a browser, or serve the output directory. The board is sortable and filterable by
category, chain, TVL band, seven-day growth and early finds, with a detail view for every protocol.

## Layout

- `main.ts` — the program: snapshot in, board, data, dashboard, screenshots and dossier out.
- `lib/model.ts` — the radar-2 model, the board builder and the farm plans.
- `vendor/makefun-board.ts` — the make.fun dossier library, byte for byte from the kit.
- `dashboard/` — the static page: `index.html`, `app.css`, `app.js`.
- `screenshots/` — the board, a protocol's detail view and a filtered view.

---

<sub>Entered on [make.fun](https://make.fun/?ref=h231977a&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
