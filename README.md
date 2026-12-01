# Stock Watchlist

Follow security prices on the web and on Android, from one Expo codebase.

- Web: https://stock-watchlist-theta-sand.vercel.app
- Android: TBD (slice 9: BrowserStack link, video, APK)

## Requirements

Status: Done, In progress, Not started.

| # | Requirement | Where in code | How verified | Status |
|---|---|---|---|---|
| F1 | At least 5 securities in the list | `DEFAULT_SYMBOLS` in `src/constants/Constants.ts` | Screen test renders at least 5 rows; live link | In progress |
| F2 | Symbol, last price and % change on each row | `formatPrice`, `formatPercent`, `getPriceDirection` in `src/logic/format.ts` | Format table tests (rounding, sign, arrow, flat); `StockRow` test, screen test; live link | In progress |
| F3 | Data from a free external API | `api/quote.ts` (Vercel function, Finnhub), `src/api/fetchQuote.ts` | Function tests (validation, every status, key in header, CDN header, CORS); client tests (timeout, cancel, every reason); live: 6 defaults 200, unknown 404, not on free plan 403, CDN MISS then HIT | In progress |
| F4 | Prices update automatically | TBD | Polling test; video in market hours | Not started |
| F5 | Add and remove securities | `addSymbol`, `removeSymbol`, `normalizeSymbol` in `src/logic/utils.ts` | Rule tables (invalid, duplicate, full list, immutability); screen test (add, remove); persistence test; video | In progress |
| F6 | Comfortable UX, adapted to each platform | TBD | Video (swipe, pull to refresh); live link (delete button) | Not started |
| D1 | Git repository | this repo | Fresh clone passes `npm ci && npm test` | In progress |
| D2 | Working web link | `vercel.json`, `api/` | Spike deployed and checked with curl and headless Chrome; final check in a private window at the audit | In progress |
| D3 | Android demo | - | BrowserStack link and video link above; APK on a GitHub Release | Not started |
| D4 | README: run, tech choices, architecture | this file | Final audit, section by section | In progress |
| G1 | The way of thinking | `DECISIONS.md`, edge cases below | Final audit | In progress |
| G2 | Technology choices | `DECISIONS.md`, tech choices below | Final audit | In progress |
| G3 | How the data is shown | TBD | Component tests for loading, error, empty, offline and stale states | Not started |
| L1 | No complex graphic design | TBD | Final audit | Not started |
| L2 | Nothing beyond the requirements | Next steps below | Final audit against the out-of-scope list | Not started |
| O1 | Offline first (my addition) | TBD | Hook and screen tests; airplane mode in the video | Not started |

## How to run

TBD (slice 8)

## Tech choices

TBD (slice 8). The full reasoning is in [DECISIONS.md](DECISIONS.md).

## Architecture

TBD (slice 8)

## Offline behavior

TBD (slice 8)

## Edge cases

TBD (slice 8)

## Next steps

TBD (slice 8)

## How I used AI

TBD (slice 8)
