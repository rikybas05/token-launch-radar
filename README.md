# Token Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/rikybas05/token-launch-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/rikybas05/token-launch-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)


Which protocol is next to launch? Token Radar ranks every pre-token protocol in the make.fun
snapshot — the 40-protocol watchlist plus the early radar's other ranked protocols — by the implied
value of a token that does not exist yet, priced the way the market prices the live-token protocols
in the same category.

## How it scores a launch

```
implied = TVL × category multiple × growth × maturity × breadth
```

- **Category multiple** — the median market-cap / TVL of the live-token protocols in the same
  category, computed from the snapshot itself (a category with fewer than 3 live protocols takes
  the global median), clamped to 0.05…1.50. A lending protocol is priced the way the market prices
  lending protocols that already trade; a DEX the way it prices DEXes.
- **Growth** — the 7-day TVL change, clamped to −60%…+120% and weighted 0.5×.
- **Maturity** — 0.6 for a brand-new protocol, rising to 1.00 at 1,460 days.
- **Breadth** — +3% per extra chain, up to 5 extra chains.

No protocol name is special-cased: the same function scores every row.

## What is set aside, and why

A wrapped, staked or bridged product of a token that already trades (WBTC is Bitcoin on Ethereum,
a staked-ETH product is ETH in a staking wrapper), a versioned pool of another protocol, and any
exchange are not protocols waiting on a launch of their own, so they are not ranked. The dashboard
counts what was set aside and shows the live-token protocols as the comparables the board is
priced against — never as candidates for it.

## The dashboard

`dashboard/` is a static page with no framework and no network: search, category and chain filters,
a watchlist-only toggle, sorting by implied value, TVL, 7-day growth or age, a live-token view, and
a detail view for every row with its value breakdown, its live-token comparables and its farm plan.
Each farm plan has 8 steps, each with a cost and a time, derived from the protocol's own record —
its category, its chains, its TVL and its age.

## Run it

```sh
# Inside the grader's container, with the sealed snapshot mounted at /input:
node main.ts

# Locally, with a snapshot file:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22, standard library only, no network, no clock, no randomness: the same snapshot always
writes the same bytes. The program writes `/output/board.json`, `/output/data.js`,
`/output/dashboard/`, `/output/screenshots/` and `/output/dossier.json`.

## Layout

- `main.ts` — entrypoint: read the snapshot, score the board, copy the dashboard and screenshots, write the dossier.
- `lib/model.ts` — the model: category multiples, implied value, farm plans, the board and the radar dataset.
- `vendor/makefun-board.ts` — the make.fun library that builds the dossier (vendored from the competition kit).
- `dashboard/` — the static dashboard: `index.html`, `app.css`, `app.js`.
- `screenshots/` — the three screenshots: the board, a protocol detail view, and a filtered view.

## License

MIT — see `LICENSE`.
