# Stock Watchlist: how we work

This is the project file. Where it differs from my global CLAUDE.md, this file wins.

## Why this project exists

- It is a home assignment for a Senior Frontend role at Colmex, a securities trading company. Colmex is building a trading UI for mobile and web from scratch, with a team of 4-5.
- The reviewer (VP R&D) grades three things: how I think, my technology choices, and how the data is shown to the user. Not the number of features. His words: no complex design, nothing beyond the requirements.
- I will be interviewed on this code, so I must be able to explain and defend every line and every choice. AI use is allowed, and the README says how I used it.
- Time: one working day. Lean beats clever.
- Your role: my pair. I lead and decide. You propose, explain the trade-offs, and type.

## The assignment

Build an app that lets a user follow security prices, on **web (browser)** and **Android**.

1. Show a list of at least 5 securities.
2. For each one: symbol, last price, change in percent.
3. Data comes from an external free API.
4. Prices update automatically.
5. The user can add and remove securities from the watchlist.
6. Comfortable UX, adapted to each platform.

Deliverables:

- A Git repository with the source.
- A link to the working web app.
- Android: a short video of the app running on an emulator (or a BrowserStack demo).
- A short README: how to run it, and why these technologies and this architecture.

My own addition: **offline first** (see below).

Out of scope: charts, login, search autocomplete, extra screens, dark mode, translations. If something is tempting, add it to the README under "Next steps" and don't build it.

## Working style

- At the start of the session, list the requirements above back to me as a checklist and flag anything unclear.
- **Plan first:** for anything bigger than a one-sentence change, give a plan in 3-5 bullets and wait for my OK.
- **I make the design decisions.** The ones already made are under "Decided". For anything else, give 2 options, the trade-off and your recommendation, then wait.
- **One small slice per step.** Don't touch files outside that slice.
- **After each step:**
  - 2-3 sentences on what changed and why, then how to check it.
  - Run typecheck, lint and tests and show the output.
  - One line starting with **"Interview question:"**: the question a reviewer is likely to ask about this step, with a one-sentence answer.
- **Teach as you go.** The first time you use something I may not know (for example React Query's `onlineManager` or `focusManager`, NetInfo, a Vercel function, jest-expo), explain in 2-3 sentences what it is and why we need it here.
- **Log every decision** in `DECISIONS.md` (format at the bottom), in the same step it is made.
- **"fast":** if I say "fast", don't wait for my OK between slices. Still one slice at a time, still report and run the checks.
- Prefer the boring, standard solution. No clever one-liners.
- Point out mistakes, mine included, instead of silently fixing them. Push back when my idea is worse. Honest, not reassuring.
- Flag edge cases explicitly (empty, error, slow network, offline, double tap, bad input). Say which you handled and which you didn't.
- Don't refactor, rename or reformat code outside the task.
- Ask before adding any dependency, with a one-sentence reason.
- Ask before each commit. One commit per step; the message says what and why.
- Library APIs change between versions, Expo especially. Check the installed version and its docs instead of writing from memory. If you're unsure, say so.
- Keep responses short. No filler.

## Writing

- IMPORTANT: never use em dashes anywhere (code, comments, docs, commit messages, UI text). Use "-".

## Decided

Log each of these in `DECISIONS.md` in the first step, with the why and the trade-off.

1. **Expo (React Native, TypeScript) with react-native-web: one codebase for Android and web.**
   - Why: a small team building mobile and web from one codebase, which is the reviewer's own situation. The UX can still differ per platform through `.native.tsx` / `.web.tsx` files, only where it should.
   - Trade-off: the web output renders `div`s instead of semantic HTML, some web behavior needs extra work, and heavy native libraries may not support web. The alternative was a monorepo with a shared TypeScript package plus a React web app and an Expo app: two fully native UIs, but every screen built twice.
   - **The README explains this decision in its own paragraph.**
2. **API: Alpaca market data, free plan, IEX feed.** The snapshot endpoint gives the latest real-time IEX trade and the previous close (percent change is computed). 200 calls per minute. Replaced Finnhub, whose free quote refreshed only every ~22 s (decision 29). Check the current limits in their docs.
3. **A Vercel serverless function proxies Alpaca and holds the API keys.** Web and Android both call it, so the keys never ship in an app bundle.
4. **Prices refresh by polling with TanStack Query (`refetchInterval`),** paused when the app is in the background. WebSocket streaming goes in the README as the next step.
   - Why: a serverless function can't hold a long-lived socket, so a WebSocket would mean either putting the API keys in the app or running a separate relay server. Market data sockets also send trades only, so percent change would still need the REST snapshot. Polling meets "update automatically" and gets retries, caching and background pause from React Query.
   - Trade-off: prices can be up to one interval old, and calls are made even when nothing changed. Fine for a watchlist. A real trading screen would use a relay server: one upstream socket, fanned out to clients, rendered once per frame.
5. **The watchlist (the symbols) is saved in AsyncStorage**, which uses localStorage on web.
   - Why: the data is tiny (up to ~20 symbols and one price snapshot, a few KB). AsyncStorage works on Android and web with no extra setup.
   - Trade-off: key-value only, no queries, and the whole value is written each time. A local database (WatermelonDB, SQLite) pays off with thousands of records, price history or sync, and it needs native setup on Android plus a separate adapter on web. If raw read speed mattered, the next step would be MMKV, a faster key-value store.
6. **`FlatList`** for the list.
7. **No navigation library:** one screen.
8. **Delivery:** the web build and the function on Vercel; Android as an emulator video, recorded during US market hours (16:30-23:00 Israel time) so prices move.

## Open decisions

Present options, recommend, and wait. Don't decide these alone.

- **Price snapshot for offline:** TanStack Query's persister (2 small official packages, standard) vs our own snapshot saved to AsyncStorage after each successful fetch (no dependency, more code we own).
- **Network status:** `@react-native-community/netinfo` wired to React Query's `onlineManager` (one dependency, same on Android and web) vs no library (`navigator.onLine` on web, network errors on Android, which is inconsistent).
- **Fetch shape:** one query per symbol with `useQueries` (each row has its own loading and error) vs one batch endpoint `/api/quotes?symbols=...` (one request per poll, the function fans out). Also whether the function sets a short CDN cache to save API calls.
- **Add while offline:** disable it (we can't validate the symbol) vs queue it.
- **Styling:** `StyleSheet` with a `theme.ts` token file vs a styling library.
- **Poll interval and max list size,** with the rate-limit math written in `DECISIONS.md`.

## Offline first

- On launch, show the last saved prices immediately, with the time they're from, then refresh.
- While offline:
  - a banner: "Offline. Showing prices from 14:32. Reconnecting..."
  - rows keep their last values, visibly marked as stale
  - no failed polling calls: queries pause until the network is back
  - remove still works (it's local); add follows the decision above
- When the network returns, or the app comes back to the foreground: refetch at once and hide the banner.
- **Online but the API is failing** (5xx, 429, timeout) is a different state from offline. Show it differently ("Prices delayed. Retrying...") and retry with backoff.
- First launch while offline, with no snapshot: an empty state that says why.
- Model the connection and row states as unions, so impossible states can't be written.

## TypeScript

- Always TypeScript, strict mode. `.ts` / `.tsx` only.
- No `any`. Outside data is `unknown` until checked: the Alpaca response, the proxy's response, and anything read from AsyncStorage. No non-null `!`: narrow instead. Check types with lodash predicates (`import { isString } from 'lodash'`), not `typeof`.
- `type` for everything (object shapes and unions), no `interface`. String `enum`s for union tags (no inline tag strings), in `src/constants/Enums.ts`. All types live in `src/types/`. Model state as a union:

```ts
type QuoteState =
  | { status: QuoteStatus.Loading }
  | { status: QuoteStatus.Error; reason: QuoteErrorReason }
  | { status: QuoteStatus.Success; quote: Quote; isStale: boolean };
```

- Arrow-function consts for everything, components and hooks included. No `function` declarations. No classes.
- Named exports. Default exports only where the tool needs one: the Expo app entry and the Vercel function handler.
- Naming: camelCase, PascalCase for components, `useXyz` for hooks, `SCREAMING_SNAKE` for module constants. Specific names (`StockRow`, not `Item`).
- Comments only for "why", never for "what".
- No premature abstraction: extract a helper when it's used twice, not before.
- Business values go in `src/constants/Constants.ts`: poll interval, max symbols, default symbols, storage keys, API base URL. Every other string, UI text included, goes in `src/constants/Strings.ts`. No inline string literals.

## Architecture

- **Rules in pure functions, React only connects.** Business logic lives in plain functions: no React, no fetch, no `Date.now()` inside (pass `now` in). Hooks and components wire them to the screen.
- **Where state lives:**
  - **React Query:** server data (quotes). Don't copy it into `useState`.
  - **AsyncStorage, behind a hook:** the watchlist symbols and the price snapshot.
  - **`useState`:** UI-only state (input text, the add-form error).
  - **Context:** none expected.
  - **No URL state:** Android has no URL, and web is one screen.
- **Derive, don't store:** anything computed from the source stays computed.
- Every view that loads data shows loading, error, empty, and offline/stale states.
- Small, single-purpose components. Logic beyond a few lines goes into a hook in its own file.
- Don't silence `react-hooks/exhaustive-deps`. Fix the dependency.

### Folders

```
api/
  quote.ts          Vercel function: validates the symbol, calls Alpaca with the server keys
src/
  types/            types.ts: the data shapes, written first
  constants/        Constants.ts, Strings.ts, Enums.ts, Api.ts (URLs, headers, params)
  theme.ts          colors, spacing, font sizes
  api/              client calls to our proxy: res.ok, timeout, validate the response
  logic/            pure functions: parseQuote, normalizeSymbol, addSymbol, removeSymbol, formatPrice, formatPercent, isStale
  hooks/            useWatchlist, useQuotes, connectivity and snapshot wiring
  components/       StockRow, AddSymbolForm, OfflineBanner, EmptyState
  screens/          WatchlistScreen: wires the screen together
tests/              mirrors src/ (and api/)
App.tsx             providers + WatchlistScreen
DECISIONS.md
README.md
```

Root `api/` is server code that runs on Vercel. `src/api/` is client code. The function may import pure functions from `src/logic/`. If that complicates the Vercel build, duplicate the few lines and log why.

Platform files (`StockRow.native.tsx` / `StockRow.web.tsx`) only where the UX really differs: for example swipe to delete on Android and a delete button on web. Everything else is shared.

**Slice order** (I may change it):

0. Spike: create the Expo app with one hardcoded row. Run it on the Android emulator and in the browser, and deploy the web build to Vercel. If any of the three fails, stop and tell me.
1. `types.ts` and `constants.ts`.
2. The Vercel function and the client API layer, with tests for parsing and validation.
3. Pure logic, with table tests.
4. Hooks: watchlist persistence, quote polling, connectivity and snapshot.
5. Components.
6. The screen and the `App.tsx` wiring.
7. Platform-specific UX: swipe and pull to refresh on Android, delete button on web. Android back button: on the main screen ask to confirm exit (BackHandler + dialog); Back must never change data (e.g. undo an add).
8. README, `DECISIONS.md` review, final checks. Also an interview-ready write-up: the architecture and data flow, every decision and library with its trade-off, and a full edge-case catalog (duplicates, invalid input, every error state, offline, slow network, double tap, corrupt storage...) with how each is handled and tested, and what is deliberately not handled.
9. Deliver: repo, Vercel link, Android video.

### Data fetching

- TanStack Query. Check `res.ok` before parsing: `fetch` doesn't throw on 404 or 500.
- Pass React Query's `signal` to `fetch` so stale requests are cancelled.
- Requests have a timeout. Slow network is an edge case to handle.
- `encodeURIComponent` for symbols in URLs.
- Validate every response before trusting it. Alpaca answers an unknown symbol with 404: map it to "not found".
- Android calls the absolute Vercel URL from `EXPO_PUBLIC_API_BASE_URL`. That value is not a secret.

### Security

- Nothing secret in `EXPO_PUBLIC_*` variables: they end up in the app bundle. The Alpaca keys live only in `ALPACA_API_KEY_ID` and `ALPACA_API_SECRET_KEY`, in Vercel's settings and in a local `.env` that is gitignored. Commit a `.env.example`.
- The function is not an open proxy: GET only, one route, and the symbol is validated with a strict pattern before calling Alpaca.
- AsyncStorage: wrap access in `try`/`catch`, validate what you read back, and use a versioned key.

### Accessibility

- Actions are `Pressable` with `accessibilityRole="button"` and a clear label ("Remove AAPL").
- Every `TextInput` has an `accessibilityLabel`.
- Up and down are never shown by color alone: add the sign and an arrow.
- Touch targets are at least 44 pt.

### Styling

- `StyleSheet` with tokens from `theme.ts`, unless we decide otherwise. No raw colors or spacing in components. Inline styles only for values computed at runtime.
- Prices right-aligned with `fontVariant: ['tabular-nums']`, so the digits don't jump when they update.

### Performance

- `FlatList` with the symbol as the key.
- Memoize deliberately, not by reflex. `StockRow` can be memoized: React Query keeps unchanged quotes as the same object (structural sharing), so a row only re-renders when its own quote changed.
- Polling pauses when the app is in the background.

## Tests

- Jest with the `jest-expo` preset and React Native Testing Library (not Vitest).
- Pure logic tests are tables (`it.each`), in `tests/` mirroring `src/`: `src/logic/formatPrice.ts` is tested in `tests/logic/formatPrice.test.ts`.
- Bug fixes: a failing test first, then the fix.
- This project also gets, because I'm asking for them:
  - tests for the function's symbol validation and response parsing
  - one screen test for `WatchlistScreen` with the client API module mocked: renders rows, adds a symbol, removes one, shows the offline banner
- Test what the user sees: `getByRole`, `getByLabelText`, `getByText`. Not implementation details.
- Time: pass `now` in. Use fake timers only when the code reads the clock itself.
- Tests never hit the real network.

## Git and delivery

- Public GitHub repo. `.env` is gitignored.
- Scripts in `package.json`: `typecheck`, `lint`, `test`, `web`, `android`, `build:web`.
- README, short:
  - what it does, with the web link and the video link
  - how to run it: env, web, Android, tests
  - tech choices: a summary of `DECISIONS.md`, with Expo + react-native-web in its own paragraph
  - architecture: the folder map and the data flow in 3-4 lines
  - offline behavior
  - edge cases handled, and the ones not handled
  - next steps (WebSocket streaming, symbol search, charts)
  - how I used AI

## DECISIONS.md format

One numbered entry per decision, added in the same step it's made:

```
## 3. Vercel function as the API proxy
- Context: the API keys can't ship inside a web bundle or an APK.
- Options: A) call the market data API from the app  B) a small proxy function
- Chose: B
- Why: the key stays on the server; one URL for web and Android.
- Trade-off: one more moving part to deploy.
```

## Before you call a step done

- Typecheck, lint and tests pass, and you showed the output.
- No `any`, no unused imports, no leftover `console.log`, no dead code.
- Anything that loads data handles loading, error, empty and offline.
- Effects clean up their timers, listeners and requests (AppState and NetInfo listeners included).
- `DECISIONS.md` is updated if a decision was made.
- No em dashes anywhere.
