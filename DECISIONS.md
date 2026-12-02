# Decisions

The current state of each decision: what was chosen over what, why, and the trade-off.

## Platform and delivery

### 1. Expo + react-native-web, one codebase
Chose one Expo codebase for Android and web over a shared TypeScript package with separate React and React Native apps. A small team builds each screen once; platform files only where UX differs. Trade-off: the web output is generic `div`s, and every library must support web.

### 2. One screen, no navigation library, FlatList
Nothing to navigate between, so no router and no URL state. FlatList over a ScrollView for its empty-state slot, stable keys and pull to refresh; virtualization doesn't matter at 12 rows. Rows aren't memoized: each takes the clock (updated every 5 s) for its "as of" label, so `React.memo` would never skip a render, and 12 rows are cheap.

### 3. Vercel for the web app and the API, deployed on every push
One project serves the static Expo export and the `api/` function on one domain. Every push to `main` deploys. CI runs typecheck, lint, the format check and the tests on every push, and the Vercel build runs typecheck and tests first, so a failing commit never replaces the live version. Trade-off: no staging step; `main` goes straight to production.

### 4. Android demo: a release APK and a video
A 75 s video recorded on the emulator during market hours, plus the APK on a GitHub release. BrowserStack was skipped: its sessions belong to the uploader's account, so a reviewer can't just open a link. The APK is built locally (`expo prebuild` + Gradle) for arm64 only: 26.5 MB instead of 82.7 MB, and every current phone is arm64.

## Data

### 5. Alpaca's free IEX feed for prices
Chose Alpaca's free real-time feed (200 calls a minute). The project started on Finnhub, but measuring it during market hours showed its free quote refreshes only every ~22 s, so prices looked stuck; Alpaca's trades are seconds old. The % change is measured against the official consolidated close of the previous trading day (Alpaca's SIP daily bars, free once 15 minutes old), not IEX's own last trade, which was off by up to 0.4 percentage points; live it now matches the consolidated reference exactly. Once the session's official close is final (16:21 New York time), the price is that close, not IEX's last or after-hours trade, which was off by up to $1.78; so outside market hours the app matches other quote sites. Trade-off: during the session the last price is an IEX trade, so it can differ by cents from a consolidated quote (the UI says "IEX real-time"), and from 16:00 to 16:21 it still shows IEX's last trade.

### 6. A Vercel function as the API proxy
The keys stay on the server, and web and Android call one URL. It accepts GET only, checks the symbol against a strict pattern before calling Alpaca, and maps every failure to a status and reason. CORS is open so local web development can call it; CORS only binds browsers, so the real protection is the above. Trade-off: one more piece to deploy.

### 7. One request per symbol, polled every 3 s, cached 5 s at the CDN
While the market is closed the app polls every 15 s instead: prices barely move, and 15 s plus the request timeout stays under the 30 s stale threshold, so rows never flicker to stale. Each symbol has its own URL, so the CDN shares one cached answer per symbol across all users, and each row gets its own loading and error state. With a 5 s cache a symbol costs at most 12 Alpaca calls a minute (the daily closes are fetched about twice a day per symbol by each warm function instance and kept in its memory; a cold start or a parallel instance fetches them again, a few extra calls a day), so the budget covers 16 different symbols at once; a list is capped at 12 (144 calls). A price is at most about 8 s old. Trade-off: more small requests than one batch call, but a batch would be cached per exact list and shared by nobody. The function doesn't batch upstream either (Alpaca has a multi-symbol snapshot): per-symbol calls win when many users watch popular symbols, batching when a few users watch long lists. Vercel's CDN caches per region, so the "shared by all users" math holds per region; with users in several regions, each region can make its own calls.

### 8. Polling with React Query, not WebSockets
React Query gives retries (only for errors that can recover), cancellation, background pause and caching. Serverless functions can't hold a socket, and market data sockets send trades without the previous close. Trade-off: prices are a few seconds old; streaming through a relay server is the next step.

## State and offline

### 9. AsyncStorage for the watchlist
A few KB of symbols; works on Android and on web (as localStorage). SQLite would pay off only with thousands of records or history. Trade-off: key-value only, the whole list rewritten on each change.

### 10. Offline first with React Query's persister and NetInfo
The persister saves the quotes to AsyncStorage and restores them before the first render, so the last prices show at once, marked stale. NetInfo tells React Query when the device is offline, so queries pause instead of failing. Adding is disabled offline, because a new symbol can't be verified. Trade-off: two small packages, and the stored format belongs to the library.

## UX

### 11. Six US stocks by default; "at least 5" is the starting list
AAPL, MSFT, NVDA, AMZN, GOOGL, TSLA. The user can remove down to zero, with an empty state; blocking removal below 5 would make remove fail unexpectedly.

### 12. Market status in local time, from a holiday table
The header shows "Market open · closes 23:00" or "Market closed · opens Mon 16:30", in the user's time zone. Computed from New York time and NYSE's 2026-2027 holidays (verified against nyse.com), so it costs no API calls and works offline. Trade-off: the table needs a yearly update, and 13:00 early closes aren't modeled.

### 13. Platform-specific touches
Android: swipe left to reveal Remove (gesture-handler), pull to refresh, and a confirmation before Back exits. Web: a remove button and a 640 px max width. Trade-off: two gesture libraries for one component.

### 14. Clear price display, simple styling
Sign, arrow and color for every change (never color alone), seconds in "as of" times, and a short green or red flash on each price tick. `StyleSheet` with one small theme file, no UI kit; every text color passes WCAG AA. English only; no symbol autocomplete.

## Code

### 15. Conventions enforced, not just written down
Strict TypeScript, string enums for every state tag, all text in `Strings.ts`, all types in one file, lodash predicates instead of `typeof`, no classes. ESLint turns the rules into errors (no `any`, no `!`, no `console.log`, exhaustive hook dependencies, spacing). Trade-off: some indirection when reading a component.

### 16. Tests at every layer
Jest with React Native Testing Library: tables for the pure logic, the function and client with `fetch` mocked, hooks against official mocks, components and the screen as a user sees them. Tests never hit the network. Beyond tests, the app was checked on the Android emulator with the network really off.
