# Stock Watchlist

Real-time US stock prices on the web and on Android, from one Expo codebase.

<img src="docs/screenshot.png" width="320" alt="The watchlist: market status, six US stocks with live prices and daily change">

- Web: https://stock-watchlist-theta-sand.vercel.app
- Android demo video: [stock-watchlist-android-demo.mp4](https://github.com/EladMaderer/stock-watchlist/releases/download/v1.0.0/stock-watchlist-android-demo.mp4) (75 s, recorded during market hours)
- Android APK: [stock-watchlist.apk](https://github.com/EladMaderer/stock-watchlist/releases/download/v1.0.0/stock-watchlist.apk) (arm64, from the [v1.0.0 release](https://github.com/EladMaderer/stock-watchlist/releases/tag/v1.0.0))

## How to run

Requirements: Node 22.13+ or 24.3+. For Android, an Android emulator (the app runs in Expo Go).

```bash
npm ci
cp .env.example .env
```

In `.env`, set `EXPO_PUBLIC_API_BASE_URL=https://stock-watchlist-theta-sand.vercel.app`. That's all you need: the web and Android apps call the deployed API, so no API keys are required. The Alpaca keys (`ALPACA_API_KEY_ID`, `ALPACA_API_SECRET_KEY`, a free pair from [alpaca.markets](https://alpaca.markets)) are only for deploying the API function yourself.

| Task | Command |
|---|---|
| Web | `npm run web` |
| Android | `npm run android` |
| Tests | `npm test` |
| Typecheck, lint, format | `npm run typecheck`, `npm run lint`, `npm run format` |

CI (GitHub Actions) runs typecheck, lint, the format check and the tests on every push. Vercel deploys the web app and `api/` from `main`, and its build runs the typecheck and tests first, so a failing commit never reaches production.

## Requirements

| Requirement | Status |
|---|---|
| At least 5 securities (6 defaults) | Done |
| Symbol, last price, % change | Done |
| Data from a free external API (Alpaca) | Done |
| Automatic price updates (every 3 s) | Done |
| Add and remove securities | Done |
| UX adapted to each platform | Done |
| Git repo, web link, README | Done |
| Android demo (video + APK) | Done |
| My addition: offline first | Done |

## Tech choices

- **Expo + react-native-web:** one codebase for Android and web, so every screen is built once; platform files only where UX differs (swipe on Android, a button on web). Trade-off: the web output is generic `div`s, and every library must support web.
- **Alpaca's free data:** real-time IEX trades, with the % change against the official consolidated close; 200 calls a minute. Finnhub was replaced after measuring that its free quote refreshes only every ~22 s.
- **A Vercel function as a proxy:** keeps the API keys off the client, and caches each symbol at the CDN for 5 s so all users share one upstream call.
- **TanStack Query:** polling, retries, cancellation, pausing in the background and offline, and a saved snapshot for offline launches.

Every decision with its options and trade-off: [DECISIONS.md](DECISIONS.md).

## Architecture

```
api/quote.ts     Vercel function: validate, call Alpaca, map errors, cache
src/logic/       pure functions: parsing, rules, formatting, market hours
src/hooks/       connect the logic to React (watchlist, quotes, connection)
src/components/  UI pieces; src/screens/ puts them together
```

The app polls `/api/quote` per symbol; the CDN answers from cache or runs the function, which asks Alpaca for the latest trade. More, including every edge case: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Offline

The last prices show on launch and stay visible, marked stale, while offline. Queries pause and resume on reconnect; adding is disabled offline because a new symbol can't be verified.

## Next steps

Consolidated (non-IEX) prices, streaming through a WebSocket relay, symbol autocomplete, charts.

## How I used AI

- **Pair programmer:** Claude Code wrote most of the code, one small slice at a time, under the rules in [CLAUDE.md](CLAUDE.md) (my starting brief).
- **I decided:** every choice was presented as options with trade-offs, and I picked; the outcomes are in [DECISIONS.md](DECISIONS.md). I overrode it often, for example on code style (no classes, no inline strings) and on scope.
- **I verified:** typecheck, lint and tests on every slice, the app on a real Android emulator with the network switched off, and the data itself. When live prices looked stuck I had the refresh rate measured, which led to switching providers; a review then showed the % change was based on the wrong close, which was measured and fixed to match the official close.
