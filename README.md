# Stock Watchlist

Follow security prices on the web and on Android, from one Expo codebase.

- Web: https://stock-watchlist-theta-sand.vercel.app
- Android: TBD (slice 9: BrowserStack link, video, APK)

## Requirements

Status: Done, In progress, Not started.

| # | Requirement | Where in code | How verified | Status |
|---|---|---|---|---|
| F1 | At least 5 securities in the list | `DEFAULT_SYMBOLS` (6) in `src/constants/Constants.ts`, `WatchlistScreen` | Screen test renders the 6 defaults with prices; seen live on web and Android | Done |
| F2 | Symbol, last price and % change on each row | `StockRow`; `formatPrice`, `formatPercent`, `getPriceDirection` in `src/logic/format.ts` | Format tables, `StockRow` and screen tests; seen live on web and Android | Done |
| F3 | Data from a free external API | `api/quote.ts` (Vercel function, Alpaca free plan, real-time IEX feed), `src/logic/parseAlpacaSnapshot.ts`, `src/api/fetchQuote.ts` | Function, parser and client tests; live: defaults 200, unknown symbol 404, CDN MISS then HIT; real-time prices on web and Android (decision 29) | Done |
| F4 | Prices update automatically | `quoteQueryOptions` (10 s `refetchInterval`), `useQuotes`, `setupQueryManagers` (pauses in background), `useRefreshQuotes` (pull to refresh) | `useQuotes` and `setupQueryManagers` tests; seen live on the Android emulator at market open (TSLA 418.03 to 415.51 within a minute); video in market hours | Done |
| F5 | Add and remove securities | `addSymbol`, `removeSymbol`, `normalizeSymbol` in `src/logic/utils.ts`; `useWatchlist`, `useAddSymbol` in `src/hooks/` | Rule tables (invalid, duplicate, full list, immutability); hook tests (saved list, corrupt storage, API check before add, double submit); screen test (add, remove); persistence test; video | In progress |
| F6 | Comfortable UX, adapted to each platform | `StockRow.android.tsx` (swipe to remove), `StockRow.tsx` (web button), `useConfirmExit` (Android back), `RefreshControl`, 640 px max width on web | Tests for the Android row, exit dialog and refresh; on the emulator: swipe, remove, add, back dialog, pull to refresh; desktop screenshot | Done |
| D1 | Git repository | this repo | Fresh clone passes `npm ci && npm test` | In progress |
| D2 | Working web link | `vercel.json`, `api/` | Spike deployed and checked with curl and headless Chrome; final check in a private window at the audit | In progress |
| D3 | Android demo | - | BrowserStack link and video link above; APK on a GitHub Release | Not started |
| D4 | README: run, tech choices, architecture | this file | Final audit, section by section | In progress |
| G1 | The way of thinking | `DECISIONS.md`, edge cases below | Final audit | In progress |
| G2 | Technology choices | `DECISIONS.md`, tech choices below | Final audit | In progress |
| G3 | How the data is shown | `src/components/` (`StockRow`, `ConnectionBanner`, `AddSymbolForm`, `EmptyState`), `src/constants/Theme.ts` | Component tests: sign + arrow + color, words for screen readers, stale tag, loading, every error message, offline vs delayed banners, empty states; WCAG AA contrast checked for every text color | In progress |
| L1 | No complex graphic design | TBD | Final audit | Not started |
| L2 | Nothing beyond the requirements | Next steps below | Final audit against the out-of-scope list | Not started |
| O1 | Offline first (my addition) | `persistOptions` and `setupQueryManagers` in `src/api/queryClient.ts`; `useConnectionStatus`, `toQuoteState`; `ConnectionBanner` | Tables, screen test, `setupQueryManagers` test (background pause, NetInfo); on the Android emulator with the network really off: banner, stale rows, Add disabled, refetch on reconnect, saved prices on an offline launch | Done |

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

- Consolidated (SIP) prices instead of IEX-only, through a paid market data plan (decision 29).
- Streaming instead of polling: a WebSocket relay server pushing trades to clients (decisions 4 and 29).
- Honor the system "reduce motion" setting for the price flash.
- Symbol autocomplete from a bundled list of popular US stocks (decision 26).
- Early closes (13:00 half days) in the market hours, and a holiday table beyond 2027 (decision 25).
- Price charts and history.

(More in slice 8.)

## How I used AI

TBD (slice 8)
