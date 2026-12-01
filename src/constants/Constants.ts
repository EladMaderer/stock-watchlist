import { Strings } from './Strings';

export const POLL_INTERVAL_MS = 10_000;
export const CDN_CACHE_SECONDS = 10;
export const REQUEST_TIMEOUT_MS = 8_000;

export const MAX_SYMBOLS = 8;
export const DEFAULT_SYMBOLS: readonly string[] = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'TSLA'];

export const STORAGE_KEYS = {
  watchlist: 'watchlist:v1',
  snapshot: 'snapshot:v1',
} as const;

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? Strings.empty;
