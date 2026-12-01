export const MS_PER_SECOND = 1_000;
export const POLL_INTERVAL_MS = 10_000;
export const CDN_CACHE_SECONDS = 10;
export const REQUEST_TIMEOUT_MS = 8_000;
export const UPSTREAM_TIMEOUT_MS = 5_000;
export const STALE_AFTER_MS = 30_000;
export const CLOCK_TICK_MS = 5_000;
export const MAX_RETRIES = 3;
export const SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const SNAPSHOT_SAVE_THROTTLE_MS = 1_000;

export const MAX_SYMBOLS = 8;
export const MAX_SYMBOL_INPUT_LENGTH = 12;
export const DEFAULT_SYMBOLS: readonly string[] = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'TSLA'];

export const STORAGE_KEYS = {
  watchlist: 'watchlist:v1',
  snapshot: 'snapshot:v1',
} as const;

export const QUERY_KEYS = {
  quote: 'quote',
} as const;

export const TIME_OF_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

export const MONTH_AND_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
};
