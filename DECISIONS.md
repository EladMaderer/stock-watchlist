# Decisions

One entry per decision, added in the step it was made.

## 1. Expo (React Native, TypeScript) with react-native-web
- Context: the app must run on Android and in the browser, built by one developer in one day. Colmex is a small team building mobile and web from scratch.
- Options: A) one Expo codebase rendered to Android and to web through react-native-web  B) a monorepo with a shared TypeScript package, a React web app and an Expo app
- Chose: A
- Why: one codebase for both platforms, which is the same situation a small team building mobile and web is in. The UX can still differ per platform through `.native.tsx` / `.web.tsx` files, only where it should.
- Trade-off: the web output renders `div`s instead of semantic HTML, some web behavior needs extra work, and heavy native libraries may not support web. Option B gives two fully native UIs, but every screen is built twice.

## 2. Finnhub free tier as the price API
- Context: the assignment asks for a free external API, and prices must refresh automatically, which costs calls.
- Options: A) Finnhub  B) Alpha Vantage
- Chose: A
- Why: the quote endpoint returns last price, percent change and a timestamp in one call. The free plan allows 60 calls per minute (finnhub.io/pricing), plus a cap of 30 calls per second for all plans, and returns 429 above either (finnhub.io/docs/api, checked 2026-12-01). The key can be sent as an `X-Finnhub-Token` header, which keeps it out of URLs and logs. Alpha Vantage's free daily limit is too low for auto refresh.
- Trade-off: the quote endpoint covers US stocks only (stated in the docs), so no TASE securities. One shared key means all users share one rate limit (see the poll interval decision).
- Update (decision 29): replaced by Alpaca's IEX feed. Measured during market hours, Finnhub's free quote refreshed only every ~22 s, often with an unchanged price.

## 3. A Vercel serverless function proxies Finnhub
- Context: the Finnhub key can't ship inside a web bundle or an APK.
- Options: A) call Finnhub from the app  B) a small proxy function
- Chose: B
- Why: the key stays on the server, and web and Android call one URL.
- Trade-off: one more moving part to deploy, and every client shares the key's rate limit.
- Update (decision 29): the function now proxies Alpaca and holds its key pair (`ALPACA_API_KEY_ID`, `ALPACA_API_SECRET_KEY`).

## 4. Polling with TanStack Query, not WebSocket streaming
- Context: "prices update automatically".
- Options: A) polling with `refetchInterval`  B) Finnhub's WebSocket
- Chose: A, paused while the app is in the background
- Why: a serverless function can't hold a long-lived socket, so B means either putting the key in the app (it goes in the socket URL) or running a separate relay server. Finnhub's socket also sends trades only, so percent change would still need the REST quote. Polling meets the requirement and gets retries, caching and background pause from React Query.
- Trade-off: prices can be up to one interval old, and calls are made even when nothing changed. A real trading screen would use a relay server: one upstream socket, fanned out to clients, rendered once per frame. Listed under "Next steps". Finnhub's docs say constant polling is not recommended; the per-symbol CDN cache (decision 14) means Finnhub sees at most one call per symbol per cache period, however many clients poll.
- Update (decision 29): with Alpaca's real-time IEX snapshot, polling every 3 s shows price changes every few seconds. Streaming through a relay remains the next step for tick-by-tick prices.

## 5. AsyncStorage for the watchlist and the price snapshot
- Context: the symbols and the last prices must survive a restart, on Android and web.
- Options: A) AsyncStorage (localStorage on web)  B) a local database (SQLite, WatermelonDB)  C) MMKV
- Chose: A
- Why: the data is tiny (up to about 20 symbols and one snapshot, a few KB), and AsyncStorage works on both platforms with no extra setup.
- Trade-off: key-value only, no queries, and the whole value is rewritten each time. B pays off with thousands of records, price history or sync, but needs native setup plus a separate web adapter. C is the next step if raw read speed mattered.

## 6. FlatList for the list
- Context: a list of rows that update every few seconds.
- Options: A) `FlatList`  B) `ScrollView` with `map`  C) a third-party list (FlashList)
- Chose: A
- Why: built in, works on web, virtualizes, and keys rows by symbol.
- Trade-off: FlashList is faster for very long lists, which a watchlist isn't, and it is one more dependency.
- Revisited in slice 6: with at most 8 rows (decision 15), virtualization does nothing for us. FlatList was kept for its empty-state slot, stable keys and pull-to-refresh control, and so raising `MAX_SYMBOLS` later needs no other change. A `ScrollView` with `map` would work equally well at this size.

## 7. No navigation library
- Context: the app is one screen.
- Options: A) no navigation  B) Expo Router or React Navigation
- Chose: A. The project was created from the `blank-typescript` template, which has no Expo Router, unlike the default template.
- Why: nothing to navigate between. No URL state either: Android has no URL, and web is one screen.
- Trade-off: adding a second screen later means adding a router then.

## 8. Delivery: Vercel for web and the function, an emulator video for Android
- Context: the assignment asks for a working web link and an Android demo.
- Options: A) Vercel plus an emulator video  B) BrowserStack for Android
- Chose: A. The video is recorded during US market hours (16:30-23:00 Israel time) so prices move. Updated by decision 13: Android also gets a release APK and a BrowserStack link.
- Why: one Vercel project serves the static web build and the function. A video needs no account on the reviewer's side.
- Trade-off: a video isn't interactive. BrowserStack would need a standalone APK (open decision).

## 9. English-only UI
- Context: the assignment is written in Hebrew.
- Options: A) English only  B) Hebrew with RTL layout  C) both, with translations
- Chose: A
- Why: tickers, prices and market data are conventionally shown in English, and translations are out of scope.
- Trade-off: no RTL support. Adding Hebrew later means RTL layout work as well as strings.

## 10. "At least 5" is the starting list, not a minimum
- Context: the assignment asks for a list of at least 5 securities, and also lets the user remove securities.
- Options: A) seed 6 defaults and allow removing down to zero, with an empty state  B) block removal below 5
- Chose: A
- Why: B makes the remove feature fail in a way the user can't predict. The requirement is met by the default list on first launch.
- Trade-off: a user can end up with fewer than 5 rows. The empty state says how to add one, and the README states this reading of the requirement.

## 11. Vercel deploys on every push to main
- Context: the web link must always show the current app, and every milestone is committed and pushed.
- Options: A) connect Vercel to the GitHub repo  B) deploy manually with the Vercel CLI
- Chose: A
- Why: the live link always matches `main`, with no manual step to forget.
- Trade-off: a broken push goes live. We push only after typecheck, lint and tests pass.

## 12. Lint enforces the project rules, not only Expo's defaults
- Context: `eslint-config-expo` leaves `any`, non-null `!` and `console.log` unchecked, and reports unused vars and missing hook dependencies only as warnings, which don't fail `npm run lint`.
- Options: A) Expo's defaults  B) add a block that makes those five rules errors
- Chose: B. `console.warn` and `console.error` stay allowed for server logs. The lint script runs `expo lint .`, because by default `expo lint` only checks `src/`, `app/` and `components/` and would skip `App.tsx` and `api/`.
- Why: written rules become checked rules, so "lint passes" means the project rules hold.
- Trade-off: about 10 lines of config we own, and any exception has to be explicit in the code. The config file stays `.js`: a `.ts` ESLint config would need one more dependency (`jiti`) just to load it.

## 13. Android demo: a release APK on BrowserStack, plus the video
- Context: the assignment names BrowserStack or a video. BrowserStack runs an uploaded APK on a real device in the browser, so it needs a standalone build, not Expo Go.
- Options: A) a video from Expo Go  B) a release APK on a GitHub Release, plus a video recorded from it  C) B plus a BrowserStack link
- Chose: C. If a free BrowserStack account can't share the app with the reviewer, we fall back to B.
- Why: the reviewer suggested BrowserStack, and an interactive app shows more than a video. The APK is a real app, without the Expo Go dev tool around it.
- Trade-off: a release build to produce (local Gradle with Android Studio's bundled JDK, or EAS in the cloud, decided in slice 9), and the API URL is baked into the APK at build time.
- Update (slice 9): went with B, a release APK on a GitHub Release plus a video recorded from it. The assignment accepts "BrowserStack or a short video", and BrowserStack's App Live sessions belong to the uploader's account, so a reviewer can't simply open a link. The APK is built locally (`expo prebuild` + Gradle with `-PreactNativeArchitectures=arm64-v8a`, Android Studio's bundled JDK, default debug signing), with no extra account. Building for arm64 only cut the APK from 82.7 MB (native code for four CPU types) to 26.5 MB; practically all current phones, and Apple Silicon emulators, are arm64.

## 14. One request per symbol, cached briefly at the CDN
- Context: every client shares one Finnhub key (60 calls per minute), and each row needs its own loading and error state.
- Options: A) `/api/quote?symbol=X`, one query per symbol with `useQueries`  B) one batch endpoint `/api/quotes?symbols=...`
- Chose: A, with a short `s-maxage` cache on each response so Vercel's CDN shares it across clients.
- Why: calls to Finnhub depend on how many different symbols are watched, not on how many people use the app, because the CDN serves the same cached response to everyone watching that symbol. One bad symbol fails only its own row. B's cache is keyed by the exact list, so users with different lists share nothing, and one slow symbol delays the whole response.
- Trade-off: N small requests per poll per client (to the CDN, not to Finnhub), and a price can be up to one cache period plus one poll interval old.
- Update (decision 29): with Alpaca the budget is 200 calls per minute and the CDN cache is 5 s; the per-symbol design is unchanged.

## 15. Poll and cache every 10 seconds, at most 8 symbols per list
- Context: one Finnhub key, 60 calls per minute, shared by every client. With decision 14 each different symbol costs 60 / (cache seconds) calls per minute, however many people watch it.
- Options: A) 10 s with at most 6 symbols  B) 10 s with at most 8  C) 15 s with at most 10  D) 30 s with at most 20
- Chose: B. `refetchInterval` 10 s, `s-maxage` 10 s, `MAX_SYMBOLS` 8, 6 default symbols.
- Why: fresher prices (at most about 20 s old: one cache period plus one poll). The budget covers 10 different symbols at once across all users. The 6 defaults cost 36 calls per minute no matter how many people watch them, and one user alone uses at most 48. A was rejected because 6 defaults would fill the list and block "add" on first launch.
- Trade-off: a group adding many different symbols at the same time can go over 60, and Finnhub answers 429. Affected rows show "Prices delayed. Retrying..." and recover with backoff. The reviewer alone and the demo video stay well under the limit. If 429s show up in practice, the fix is one constant (C).
- Update (decision 29): Alpaca allows 200 calls per minute. Poll 3 s, CDN cache 5 s, so each symbol costs 12 calls per minute and the budget covers 16 different symbols at once; `MAX_SYMBOLS` is 12 (a full list costs 144). A price is at most about 8 s old.

## 16. Default watchlist: 6 US stocks
- Context: the list needs at least 5 securities on first launch (decision 10), and Colmex's own market is Israeli.
- Options: A) US stocks only  B) US stocks plus an ETF (SPY)  C) include TASE or crypto symbols
- Chose: A. AAPL, MSFT, NVDA, AMZN, GOOGL, TSLA.
- Why: familiar, heavily traded companies whose prices move all session. TSLA is volatile, so updates are easy to see. Scope stays US stocks only.
- Trade-off: no Israeli securities, which is Colmex's home market. The user can still type any symbol the API returns a quote for; we don't check the security type, because that would cost an extra API call per add.

## 17. String enums for union tags, and every string in Strings.ts
- Context: union tags (`status`, `reason`, `kind`) and UI text would otherwise be string literals scattered through the code.
- Options: A) inline literals  B) const objects with `as const`  C) TypeScript string enums for tags in `src/constants/Enums.ts`, plus `src/constants/Strings.ts` for all other strings, UI text included
- Chose: C
- Why: one named value works in both types and runtime code, narrowing still works, and a typo is a compile error instead of a silent mismatch. All text in one file is easy to review, and tests assert against the same constants.
- Trade-off: enums are TypeScript-only runtime code (some teams avoid them), and reading a screen means jumping to `Strings.ts` to see its text. Regular enums only: `const enum` doesn't work with Babel.

## 18. lodash predicates instead of typeof
- Context: validating `unknown` data (Finnhub, our API, AsyncStorage) needs many type checks.
- Options: A) `typeof` checks  B) lodash with per-method imports (`lodash/isString`)  C) lodash with named imports from `lodash`
- Chose: C
- Why: `isString(x)` reads better than `typeof x === 'string'`, and `import { isString } from 'lodash'` is the simplest import form.
- Trade-off: one more dependency, and the whole of lodash (about 70 KB minified) goes into the web bundle, because Metro can't strip unused code from lodash's CommonJS build. Per-method imports (B) would fix that if bundle size matters. lodash's `isFinite` and `isPlainObject` aren't TypeScript type guards, so a small `isRecord` guard stays.

## 19. Symbols outside the free plan get their own reason
- Context: live calls showed Finnhub has two ways of refusing a symbol. A truly unknown one returns 200 with a price of 0, but some known symbols return 403 "You don't have access to this resource" on the free plan. Treated as a server error, the app would show "Prices delayed. Retrying..." and retry forever.
- Options: A) map 403 to `notFound`  B) a separate `notAvailable` reason, returned as 403
- Chose: B
- Why: the user gets an accurate message ("isn't available on the free data plan" instead of "not found"), and the add form rejects it at once instead of adding a row that never loads.
- Trade-off: one more reason to map and test.
- Update (decision 29): removed. Alpaca has no equivalent of Finnhub's per-symbol 403; an unknown symbol is a 404, and 401/403 now mean a configuration problem (logged, returned as 502).

## 20. Local development calls the deployed API, with CORS open
- Context: on Vercel the web app calls `/api/quote` on its own origin. Android has no origin, so it uses `EXPO_PUBLIC_API_BASE_URL` (the Vercel URL). Local web (`localhost:8081`) then calls Vercel cross-origin, which the browser blocks without a CORS header.
- Options: A) `Access-Control-Allow-Origin: *` on every response  B) `vercel dev` to run the function locally  C) a dev-only proxy in Metro's config
- Chose: A, set once around the whole handler so error responses carry it too (otherwise the browser hides a 404 or 429 from the app).
- Why: one header, the same setup for local web and Android, nothing extra to run. CORS only restricts browsers, so limiting it to localhost would add no protection: curl and servers can already call the API. What protects it is GET only, strict symbol validation, the server-side key and the CDN cache.
- Trade-off: other sites' JavaScript can call our API and use the shared Finnhub budget. Local development uses the production API.
- Update (decision 29): the shared budget is now Alpaca's 200 calls per minute.

## 21. NetInfo tells React Query when the device is offline
- Context: React Query's `onlineManager` pauses queries while offline and refetches on reconnect, which is exactly the offline-first rule. On web it listens to the browser's online and offline events itself; on React Native it has no such events and assumes it is always online.
- Options: A) `@react-native-community/netinfo` wired to `onlineManager`  B) no library: browser events on web, failed requests on Android
- Chose: A
- Why: offline behaves the same on both platforms: queries pause instead of failing, the offline banner shows, and everything refetches on reconnect. It's included in Expo Go, supports web, and is the pairing React Query documents for React Native.
- Trade-off: one more dependency. Without it, Android would retry failing requests and show "Prices delayed" instead of "Offline".

## 22. React Query's persister saves the price snapshot
- Context: on launch, and with no network, the app should show the last prices at once with their time, then refresh.
- Options: A) the official persister (`@tanstack/react-query-persist-client` + `@tanstack/query-async-storage-persister`) saving the query cache to AsyncStorage  B) our own snapshot saved after each fetch and fed back as initial data
- Chose: A, with `buster` set to the snapshot storage version and a `maxAge`.
- Why: the standard solution, with less code to own. Restore timing (before the first render) and throttled saves are handled for us, and each quote keeps its `dataUpdatedAt`, which gives "Showing prices from 14:32".
- Trade-off: two dependencies, and the stored format belongs to the library, so restored data isn't run through our validators; `buster` and `maxAge` drop incompatible or old caches instead.

## 23. Add is disabled while offline
- Context: adding a stock checks with the API that the symbol exists and is on the free plan before saving it. Offline, that check can't run.
- Options: A) disable Add while offline, with a short hint  B) queue the add and verify it when the network returns
- Chose: A. Remove still works offline, since it is local.
- Why: the smallest correct behavior. Only verified symbols ever reach the list, and offline first stays in scope.
- Trade-off: the user can't add while offline. B would need a third row state (pending, unverified), a persisted queue, and a delayed "that symbol wasn't real" message, for a rare case.

## 24. StyleSheet with a small theme file
- Context: the reviewer asked for no complex design; the app needs consistent colors, spacing and type on Android and web.
- Options: A) React Native `StyleSheet` with tokens in a theme file  B) a styling library such as NativeWind (Tailwind classes)
- Chose: A
- Why: no dependency and no build configuration, identical on both platforms, and tokens keep every component consistent.
- Trade-off: more verbose styles than utility classes, and no theming system (dark mode is out of scope anyway).

## 25. The header pill shows the market, not the connection
- Context: the pill said "Live" whenever the API answered, even with the market closed and prices frozen at the last close, which suggested moving prices. Users also need to know when trading starts, in their own time.
- Options for holidays: A) a pure function with a small NYSE holiday table  B) Finnhub's market-status endpoint  C) ignore holidays
- Chose: A. The pill reads "Market open · closes 23:00" or "Market closed · opens Mon 16:30", with the session hours below it ("local time"), all in the user's time zone. Connection problems stay in the banner only, so each element has one meaning.
- Why: no API calls from the shared budget, works offline, and is a pure, tested function. New York time comes from `Intl` with `timeZone: 'America/New_York'`, so daylight saving is handled on both sides.
- Verified: all 20 holiday dates match nyse.com/markets/hours-calendars (checked 2026-12-01). Early closes per NYSE: Nov 27 and Dec 24 2026, Nov 26 2027.
- Trade-off: the holiday table covers 2026-2027 and needs a yearly update. Early closes (13:00 half days, about 3 a year) are not modeled, so on those days the pill says "open" until 16:00 New York time. B would know holidays without a table, but costs API calls, does not say when the market opens next, and fails offline.

## 26. No symbol autocomplete
- Context: suggestions after 2 letters were considered.
- Options: A) none  B) a bundled list of popular US stocks  C) Finnhub's search API
- Chose: A
- Why: the reviewer asked for nothing beyond the requirements, and add and remove are already met. C would spend the shared 60 calls a minute on keystrokes.
- Trade-off: users must know the ticker. Listed under "Next steps", with B as the preferred approach.

## 27. Swipe to remove on Android with gesture-handler, a button on web
- Context: "comfortable UX adapted to each platform". Swiping a row is the Android idiom; a visible button suits a mouse.
- Options: A) `react-native-gesture-handler`'s `ReanimatedSwipeable` (plus reanimated)  B) React Native's `PanResponder` and `Animated`, no dependency  C) no swipe, long-press to remove
- Chose: A, as a lean POC: `StockRow.android.tsx` wraps the shared `StockRowContent` in the swipeable; `StockRow.tsx` (web and tests) keeps the ✕ button. Swipe reveals a red Remove that needs a tap, so an accidental swipe never deletes. TalkBack gets the same action through `accessibilityActions`, since a swipe is not accessible.
- Why: the standard library; gestures run on the native thread; included in Expo Go; Expo's Babel preset adds the worklets plugin by itself.
- Trade-off: two dependencies (gesture-handler, reanimated) for one component, and reanimated's Jest mock does not run under Jest here, so the Android row test mocks the swipeable and covers our row, not the gesture. Also in this slice: pull to refresh (skipped while offline, so a paused refetch can't leave the spinner stuck), a confirm dialog on the Android back button that never changes data, and a 640 px max width on web.

## 28. Poll the CDN every 3 s and show that the app is alive
- Context: testing during market hours, visible price changes sometimes took 50 s, and the screen looked stuck. Measured: Finnhub's free quote refreshes its snapshot about every 22 s (all symbols at once), and often with the same price, so a visible change can take 2-3 snapshots. Our pipeline added up to 20 s on top (10 s CDN cache + 10 s poll).
- Options: A) poll our CDN every 3 s, keep the 10 s cache, and make freshness visible  B) Finnhub's WebSocket through a relay server  C) both
- Chose: A. The poll is 3 s, the CDN cache stays 10 s, so Finnhub still gets at most 6 calls per symbol per minute (decision 15's math is unchanged) and cache hits never run our function. The header shows "Checked 3s ago", ticking every second; "as of" times include seconds for today's quotes; each real tick flashes the price green or red for 0.8 s (built-in `Animated`, compared with the previous price, not the daily change).
- Why: removes most of our own delay at no API cost, and a tester can see the app working even when the source has not moved.
- Trade-off: about 3x more requests to Vercel's CDN per open app (fine for a demo, worth watching on the free plan's monthly request allowance), and visible price changes are still bound by Finnhub's ~22 s snapshot.
- B is the real fix, but it is not a replacement: Finnhub's free WebSocket allows 50 symbols and one connection per API key, and sends trades only (price, volume, time; no previous close or % change, nothing outside market hours). So it needs an always-on relay (one upstream socket fanned out to clients; Vercel functions can't hold sockets) alongside the REST quote for % change and closed-market snapshots. Listed first under "Next steps".
- Update (decision 29): the data source changed instead. With real-time IEX trades the "Checked Xs ago" counter was removed (prices visibly move); the 3 s poll, seconds in "as of" and the price flash stay.

## 29. Switch the price source from Finnhub to Alpaca (IEX, real-time)
- Context: during market hours prices sometimes took 20-50 s to change on screen. Measured: Finnhub's free quote is a snapshot refreshed about every 22 s for all symbols at once, often with the same price. For a live trading watchlist that looks stuck, and no polling rate can fix a slow source.
- Options: A) Alpaca's free market data (IEX exchange, real-time REST snapshot)  B) Finnhub's WebSocket through an always-on relay server  C) keep Finnhub and only label the delay
- Chose: A
- Why: measured over 60 s, AAPL's and TSLA's prices changed in 12 and 13 of 20 samples taken every 3 s, with trade times 0-5 s old. 200 calls per minute instead of 60. The architecture stays: same Vercel function, CDN cache, client, offline behavior and UI; only the upstream call and its parser changed. Unknown symbols are a clean 404. B needs a server that free hosts put to sleep when idle (cold starts exactly when a reviewer opens the link), one upstream connection per key, and still a REST call for the previous close.
- Trade-off: IEX is one exchange (about 2-3% of US volume), so the last price and the previous close can differ by cents from consolidated (SIP) prices a broker shows; the UI says "IEX real-time". A paid SIP feed is the next step. The account needs a key pair (ID and secret), both server-side only.
- Changes: `parseAlpacaSnapshot` replaces `parseFinnhubQuote` (latest trade price and time, change versus the previous daily close); `notAvailable` and the Finnhub enum and type were removed; CDN cache 5 s, `MAX_SYMBOLS` 12; "Checked Xs ago" removed.
