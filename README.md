# Stock Watchlist

Real-time US stock prices on the web and on Android, from one Expo codebase.

- Web: https://stock-watchlist-theta-sand.vercel.app
- Android demo video: [stock-watchlist-android-demo.mp4](https://github.com/EladMaderer/stock-watchlist/releases/download/v1.0.0/stock-watchlist-android-demo.mp4) (75 s, recorded during market hours)
- Android APK: [stock-watchlist.apk](https://github.com/EladMaderer/stock-watchlist/releases/download/v1.0.0/stock-watchlist.apk) (arm64, from the [v1.0.0 release](https://github.com/EladMaderer/stock-watchlist/releases/tag/v1.0.0))

## How to run

Requirements: Node 22.13+ or 24.3+. For Android, an Android emulator (the app runs in Expo Go).

```bash
npm ci
cp .env.example .env
```

In `.env`:

- `ALPACA_API_KEY_ID`, `ALPACA_API_SECRET_KEY`: a free key pair from [alpaca.markets](https://alpaca.markets) (paper account, no funding). Used only by the server function.
- `EXPO_PUBLIC_API_BASE_URL`: `https://stock-watchlist-theta-sand.vercel.app`, the API that local web and Android call.

| Task | Command |
|---|---|
| Web | `npm run web` |
| Android | `npm run android` |
| Tests | `npm test` |
| Typecheck, lint | `npm run typecheck`, `npm run lint` |

Vercel deploys the web app and `api/` on every push to `main`, with the two Alpaca keys in its environment variables.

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

Built with Claude Code as a pair programmer, under the rules in [CLAUDE.md](CLAUDE.md). I made each decision from proposed options and reviewed every change.
