# Architecture

How the app works and which edge cases it handles. Decisions and trade-offs are in [DECISIONS.md](../DECISIONS.md).

## Overview

```
App (Android + web, one Expo codebase)
  useWatchlist → AsyncStorage (the symbols)
  useQuotes    → React Query: one query per symbol, every 3 s, saved for offline
       │ GET /api/quote?symbol=AAPL
Vercel CDN (5 s cache per symbol) → on a miss runs api/quote.ts
       │ keys in headers, symbol validated, errors mapped
Alpaca (free plan): latest IEX trade + consolidated previous close
```

- **Rules are pure functions** in `src/logic/` (parsing, watchlist rules, formatting, market hours, row states), with `now` passed in. Hooks and components only connect them to the screen.
- **Each kind of state lives in one place:** quotes in React Query, symbols in AsyncStorage, form state in `useState`.
- **A row is a union:** loading, error with a reason, or a price that may be stale.

## Request path

- **Client:** polls every 3 s (15 s while the market is closed), times out after 8 s, passes React Query's cancel signal, checks `res.ok`, and validates the response.
- **CDN:** caches successful answers for 5 s, shared by all users; errors are never cached.
- **Function:** GET only; validates the symbol before calling Alpaca; 5 s timeout; maps 404 to "not found", 429 to "rate limited", other failures to "server".
- **% change:** against the official consolidated close of the last trading day before the trade's New York date (Alpaca's SIP daily bars). Each warm function instance keeps the bars per symbol and fetches them again only when a session starts or its close becomes final (a cold start or a parallel instance fetches them again); if they're unavailable, IEX's own close is used and the fallback is logged.
- **After the close:** once the session's official close is final (16:00 New York time, plus the 15 min free-plan delay and a 5 min margin), the price is that close and the % is against the session before, so after-hours IEX trades never show.
- **Retries:** up to 3 with backoff, only for errors that can recover (server, rate limit, timeout, network).
- **Budget:** Alpaca allows 200 calls a minute; each symbol costs at most 12, so 16 different symbols fit at once, and a list is capped at 12. A price is at most about 8 s old.

## Offline

- The last quotes are saved to AsyncStorage and restored before the first render (kept up to 7 days).
- Offline, queries pause, rows keep their prices marked "Stale", and a banner shows when the prices are from. Remove works; Add is disabled.
- Back online or back in the foreground, everything refetches.
- An API that is failing while online shows a different "Prices delayed" banner and retries.

## Edge cases

**Handled and tested:**

- Adding: empty input, lowercase and spaces (normalized), invalid characters, class shares like `BRK.B`, duplicates in any case, a full list, unknown symbols (checked with the API before saving), API errors while adding (the typed text stays), double taps, adding offline (disabled).
- Saved list: first launch (defaults), a saved empty list (stays empty), corrupt or unreadable storage (defaults), invalid or duplicate entries (cleaned), a failed save (kept in memory), two quick removes.
- Server: non-GET requests, invalid symbols, missing keys, every Alpaca error status, timeouts, malformed responses, CORS on every response.
- Display: a failed refresh keeps the last price marked stale; one failing row doesn't affect the others; changes that round to 0.00% show no arrow; up and down shown by sign, arrow and color, and spoken for screen readers; quotes from another day show the date; a price flash only on a real tick.
- Connection: offline, reconnect, launching offline with or without saved prices, unknown network state at startup (treated as online), background pause, pull to refresh while offline (no stuck spinner).
- Market hours: weekends, holidays including observed days, both daylight-saving switches, the exact closing minute, all in local time.
- Android: Back asks before exiting and never changes data; swipe needs a tap to delete; remove is available to screen readers.

**Not handled, on purpose:**

- 13:00 early closes, and holidays after 2027.
- The system "reduce motion" setting for the price flash.
- Consolidated prices (IEX only).
- More than 12 symbols per list, and symbol search.
- Many users watching many different symbols at once could exceed the shared limit; rows would show "Prices delayed" and recover.

## Testing

300+ Jest tests in `tests/`, mirroring `src/` and `api/`: tables for the pure logic, the function and client with `fetch` mocked, hooks against official AsyncStorage and NetInfo mocks, and components and the screen queried the way a user sees them. Tests never hit the network. The app was also checked on the Android emulator with the network really switched off.
