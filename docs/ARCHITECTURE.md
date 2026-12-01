# Architecture

How the app is built, why, and every edge case it handles. The short version is in the [README](../README.md); each decision with its options and trade-off is in [DECISIONS.md](../DECISIONS.md).

## Overview

```
 Android app / web app (one Expo codebase)
   WatchlistScreen
     useWatchlist ── AsyncStorage (the symbols)
     useQuotes ───── React Query, one query per symbol, every 3 s
                     persisted to AsyncStorage (offline snapshot)
        │  GET /api/quote?symbol=AAPL
        ▼
 Vercel CDN ── cache hit (5 s): answered without running the function
        │  miss
        ▼
 api/quote.ts (Vercel function, holds the keys)
        │  GET /v2/stocks/AAPL/snapshot?feed=iex
        ▼
 Alpaca market data (free plan, real-time IEX trades)
```

Three rules shape the code:

1. **Business rules are pure functions** (`src/logic/`): parsing, watchlist rules, formatting, market hours, row states. No React, no fetch, no clock inside; `now` is passed in. Hooks and components only connect them to the screen.
2. **Each kind of state lives in one place.** Server data in React Query, the saved symbols in AsyncStorage behind `useWatchlist`, UI-only state (input text, form error) in `useState`. Nothing is copied between them; anything computable is computed.
3. **State is modeled as unions**, so impossible states can't be written: a row is `loading`, `error` with a reason, or `success` with a quote and an `isStale` flag.

## The request path and the rate-limit math

- **The client** polls each symbol every **3 s** (`POLL_INTERVAL_MS`). `fetchQuote` adds an 8 s timeout, passes React Query's cancel signal (`AbortSignal.any` with `AbortSignal.timeout`), checks `res.ok`, validates the body with `parseQuote`, and turns every failure into a `QuoteErrorReason`.
- **The CDN** caches each symbol's successful response for **5 s** (`s-maxage=5`). Cache hits never reach the function or Alpaca, and they are shared by every user. Errors are never cached.
- **The function** accepts GET only, validates the symbol against `^[A-Z]{1,5}(\.[A-Z]{1,2})?$` before anything else, calls Alpaca with a 5 s timeout and the key pair in headers, and maps the answer: 404 → `notFound`, 429 → `rateLimited`, 401/403/5xx → logged and `server`, a malformed body → `invalidResponse`, a timeout → 504.
- **The budget:** Alpaca's free plan allows 200 calls a minute. With a 5 s cache each *different* symbol costs at most 12 calls a minute, however many people watch it. The budget therefore covers 16 different symbols at once across all users; one user's full list (`MAX_SYMBOLS` = 12) costs 144. A price is at most about 8 s old (5 s cache + 3 s poll), and IEX trades for liquid stocks arrive every second or two.
- **Why not faster:** a 3 s cache would cost 20 calls per symbol, so 12 symbols would exceed the limit for a single user.

### Why Alpaca and not Finnhub (measured)

The first version used Finnhub. During market hours its free quote turned out to be a snapshot refreshed about every 22 s for all symbols at once, often with an unchanged price, so the screen could look frozen for close to a minute. No polling rate fixes a slow source. Alpaca's free IEX feed was measured before switching: over 60 s, AAPL and TSLA changed price in 12 and 13 of 20 samples taken every 3 s, with trades 0-5 s old. The switch only replaced the upstream call and its parser. The trade-off, IEX being one exchange, is shown in the UI ("IEX real-time").

## Client resilience

| Concern | How |
|---|---|
| Retries | Only recoverable reasons retry (server, rate limit, timeout, network, invalid response), up to 3 times with backoff. Not found and invalid symbol fail at once. |
| Cancellation | React Query aborts requests that are no longer needed (a removed row, an unmounted screen, a manual refresh). A cancel is rethrown quietly, never shown as an error. |
| Background | `AppState` drives React Query's `focusManager`, so polling stops in the background and refetches on return. |
| Offline | NetInfo drives `onlineManager`, so queries pause instead of failing, and refetch on reconnect. An unknown state at startup counts as online. |
| Validation | Every outside value is `unknown` until checked: Alpaca's body (server), our API's body (client), and whatever AsyncStorage returns. |

## Offline first

- **Snapshot:** React Query's persister saves the query cache to AsyncStorage (throttled to once a second) and restores it before the first render. `buster` (the storage version) and `maxAge` (7 days) drop old or incompatible caches. `gcTime` equals `maxAge`, so restored quotes aren't garbage collected before they're shown.
- **Connection status** is derived, not stored: offline (from `onlineManager`, the same signal that pauses the queries) takes priority over API failing (any recoverable failure that isn't just a paused query), and both over online.
- **Stale rows:** a quote stays on screen but is marked stale when its last refresh failed, is retrying, is paused offline, or is older than 30 s. A `useNow` clock ticks every 5 s, so rows turn stale even when nothing else re-renders.
- **Add** is disabled offline: a new symbol can't be verified, and only verified symbols may enter the list.

## Presentation

- Every price is right-aligned with tabular figures, so digits don't jump.
- Up and down are never shown by color alone: sign, arrow, color, and words for screen readers ("down 0.50%").
- The direction follows the *displayed* rounding, so `0.00%` is never shown as up or down.
- Each row shows when its trade happened ("as of 17:23:21", or a date if it isn't from today).
- The header shows whether the US market is open, with the next open or close in the user's local time, computed from New York's wall clock (DST-safe) and NYSE's 2026-2027 holidays (verified against nyse.com).
- Each price tick flashes green or red for 0.8 s, compared with the previous price, not with the daily change.
- Every text color passes WCAG AA contrast against the background.

## Platform-specific UX

| | Android | Web |
|---|---|---|
| Remove | Swipe left reveals Remove; a tap confirms. TalkBack gets the same as an accessibility action. | A ✕ button on each row |
| Refresh | Pull to refresh (skipped offline so the spinner can't get stuck on a paused fetch) | Automatic only |
| Back | Asks "Exit Stock Watchlist?"; never changes data | Browser history (not touched) |
| Layout | Safe-area insets, edge to edge | Centered, max 640 px wide |

## Testing

281 Jest tests with React Native Testing Library, in `tests/` mirroring `src/` and `api/`:

- **Pure logic** as tables (`it.each`): parsing, validation, watchlist rules, formatting, market hours, row and connection states.
- **The function** in Node with `fetch` mocked: every status path, keys sent only in headers, cache and CORS headers.
- **The client** with `fetch` mocked: every status-to-reason mapping, timeout, caller cancel, invalid bodies.
- **Hooks** against the official AsyncStorage and NetInfo mocks and a real `QueryClient`.
- **Components and the screen** queried the way a user sees them (`getByRole`, `getByLabelText`, `getByText`).

Tests never hit the network. Beyond tests, the app was checked on the Android emulator (with the network really switched off) and in the browser, and the live API with curl.

## Security

- The Alpaca keys exist only in Vercel's environment and a gitignored local `.env`; they are sent in request headers, never in URLs. Nothing secret uses an `EXPO_PUBLIC_` variable (those are bundled into the app).
- The function is not an open proxy: GET only, one route, a strict symbol pattern checked before any upstream call.
- CORS is open (`*`) so local web development can call the deployed API. CORS only binds browsers; what protects the API is the above plus the CDN cache that caps upstream calls.

## Edge cases

Each case lists how it is handled and where the evidence is.

### Adding a symbol

| Case | Handling | Evidence |
|---|---|---|
| Empty input or spaces only | Add is disabled | `AddSymbolForm` test |
| Lowercase or surrounding spaces (` meta `) | Normalized to `META` | `normalizeSymbol` table; screen test |
| Digits, symbols, too long | "Use 1 to 5 letters, like META." No API call | `addSymbol` table; `useAddSymbol` test |
| Class shares (`BRK.B`) | Accepted | `isValidSymbol` table; live 200 |
| Duplicate, in any case | "Already in your list." No API call | `addSymbol` table; screen test |
| List full (12) | Explains the demo limit; a duplicate is reported before "full" | `addSymbol` table; form test |
| Unknown symbol | Checked with the API before saving: "No stock found" | function test; live 404 |
| API trouble while adding | A clear message; the typed text stays so it can be fixed | `useAddSymbol` and form tests |
| Double tap, or Enter and the button together | One request, one add | `useAddSymbol` test |
| Offline | Add disabled, with a hint | form and screen tests; emulator |
| Very long paste | Input capped at 12 characters | `maxLength` on the field |

### The saved watchlist

| Case | Handling | Evidence |
|---|---|---|
| First launch | The 6 defaults, saved at once | `useWatchlist` test |
| User removed everything | An empty saved list stays empty (no defaults coming back) | `useWatchlist` test |
| Corrupt JSON, wrong shape | Falls back to the defaults | `parseJson`, `parseWatchlist` tables; hook test |
| Invalid entries, duplicates, too many | Kept entries are the valid, unique, first 12 | `parseWatchlist` table |
| Storage can't be read | Defaults | hook test |
| Storage can't be written | A warning; the change stays in memory | hook test |
| Two quick removes | Both apply (functional updates) | hook test |
| Removing a symbol not in the list | No change | `removeSymbol` table |

### API and network

| Case | Handling | Evidence |
|---|---|---|
| Non-GET request | 405 with `Allow: GET` | function test |
| Invalid or missing symbol | 400 before any upstream call | function test |
| Missing server keys | 500 and a log line | function test |
| Alpaca 404 / 429 / 401 / 403 / 5xx | `notFound` / `rateLimited` (logged) / `server` (logged) | function tests |
| Upstream timeout (5 s) or network failure | 504 `timeout` / 502 `network` | function tests |
| Malformed body or missing trade | 502 `invalidResponse` | function and parser tests |
| Errors cached by the CDN | Never; only successes get `s-maxage` | function test; live headers |
| Slow client network (8 s) | `timeout`, retried with backoff | client test |
| A request no longer needed | Cancelled, not reported as an error | client test |
| Our API returns an unexpected shape | `invalidResponse` | `parseQuote` table; client test |
| Rate limit exceeded | "Prices delayed. Retrying..." with backoff | connection tables; banner test |

### Showing prices

| Case | Handling | Evidence |
|---|---|---|
| A refresh fails | Last price kept, dimmed, tagged "Stale" | `toQuoteState` table; `useQuotes` test |
| A price older than 30 s | Marked stale | `isStale` table |
| One symbol fails, others fine | Only that row shows its error | `useQuotes` test |
| Change rounds to zero (±0.004%) | `0.00%`, no arrow, neutral color | format tables |
| Half-cent rounding (±0.005%) | Symmetric: `▲ +0.01%` / `▼ -0.01%` | format tables |
| Color-blind or screen reader users | Sign and arrow, plus "up 1.27%" spoken | `StockRow` test |
| A quote from another day | The date is shown ("as of Nov 27, 21:00") | `formatAsOf` table |
| First price after loading, or no change | No flash | `usePriceFlash` test |
| A tick against the day's direction | Flashes by the tick (a red flash on a green day) | `usePriceFlash` test; emulator |

### Connection and lifecycle

| Case | Handling | Evidence |
|---|---|---|
| Going offline | Banner with the prices' time, stale rows, queries paused, Add disabled | screen test; emulator |
| Back online | Immediate refetch; banner and stale tags clear | emulator |
| Launch offline with saved prices | Prices shown at once | emulator |
| Launch offline with nothing saved | An empty state explains why | screen logic (`isOfflineWithNoPrices`); `EmptyState` test covers the message, not this path |
| Network state unknown at startup | Treated as online | `setupQueryManagers` test |
| API failing while online | A different, blue "Prices delayed" banner | banner test; tables |
| App in the background | Polling paused; refetch on return | `setupQueryManagers` test |
| Pull to refresh while offline | Ends at once instead of a stuck spinner | `useRefreshQuotes` test |

### Market hours

| Case | Handling | Evidence |
|---|---|---|
| Weekends | Next open is Monday | market table |
| Holidays, including observed days (July 3 2026, June 18 2027) | Skipped; dates verified against nyse.com | market table |
| Daylight saving (both switches) | Correct UTC instants on both sides | market table |
| The exact closing minute | Closed | market table |
| User's time zone | All times in local time | `MarketPill` test; emulator |

### Android

| Case | Handling | Evidence |
|---|---|---|
| Back on the main screen | Confirmation dialog; Cancel keeps the app; nothing changes | `useConfirmExit` test; emulator |
| Back with the keyboard open | Closes the keyboard first | Android's own behavior; not specifically tested |
| Accidental swipe | Reveals Remove; needs a tap to delete | emulator |
| Screen reader | Remove offered as an accessibility action | Android row test |
| Notches and navigation bars | Safe-area insets | emulator |

### Not handled (deliberately)

- Early closes (13:00 half days, about 3 a year): the pill says "open" until 16:00 New York time.
- Holidays after 2027: the table needs a yearly update.
- The system "reduce motion" setting: the price flash ignores it.
- Consolidated prices: IEX only, so prices can differ by cents from a broker's.
- More than 12 symbols per list, and symbol search or autocomplete.
- Many users watching many different symbols at once could exceed the shared 200 calls a minute; rows would show "Prices delayed" and recover with backoff.
