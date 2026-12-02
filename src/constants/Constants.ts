const MS_PER_SECOND = 1_000;

export const PERCENT = 100;
export const POLL_INTERVAL_MS = 3_000;
export const CLOSED_POLL_INTERVAL_MS = 15_000;
export const CDN_CACHE_SECONDS = 5;
export const REQUEST_TIMEOUT_MS = 8_000;
export const UPSTREAM_TIMEOUT_MS = 5_000;
export const STALE_AFTER_MS = 30_000;
export const CLOCK_TICK_MS = 5_000;
export const PRICE_FLASH_MS = 800;
export const MAX_RETRIES = 3;
export const SNAPSHOT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const SNAPSHOT_SAVE_THROTTLE_MS = 1_000;

export const MAX_SYMBOLS = 12;
export const MAX_SYMBOL_INPUT_LENGTH = 12;
export const DEFAULT_SYMBOLS: readonly string[] = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'TSLA'];

export const STORAGE_KEYS = {
  watchlist: 'watchlist:v1',
  snapshot: 'snapshot:v1',
} as const;

export const QUERY_KEYS = {
  quote: 'quote',
} as const;

// Only queries a row is using; removed symbols stay cached (and restored ones have no fetch function).
export const ACTIVE_QUERIES = 'active';

export const TIME_OF_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
};

export const TIME_WITH_SECONDS_FORMAT: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
};

export const MONTH_AND_DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: 'short',
  day: 'numeric',
};

const SECONDS_PER_MINUTE = 60;

export const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

export const MS_PER_MINUTE = SECONDS_PER_MINUTE * MS_PER_SECOND;
export const MS_PER_DAY = HOURS_PER_DAY * MINUTES_PER_HOUR * MS_PER_MINUTE;

const MARKET_TIME_ZONE = 'America/New_York';

export const MARKET_OPEN_MINUTES = 9 * MINUTES_PER_HOUR + 30;
export const MARKET_CLOSE_MINUTES = 16 * MINUTES_PER_HOUR;

// NYSE full-day closures, as New York calendar dates (Date.UTC months are 0-based).
export const MARKET_HOLIDAYS: readonly number[] = [
  Date.UTC(2026, 0, 1),
  Date.UTC(2026, 0, 19),
  Date.UTC(2026, 1, 16),
  Date.UTC(2026, 3, 3),
  Date.UTC(2026, 4, 25),
  Date.UTC(2026, 5, 19),
  Date.UTC(2026, 6, 3),
  Date.UTC(2026, 8, 7),
  Date.UTC(2026, 10, 26),
  Date.UTC(2026, 11, 25),
  Date.UTC(2027, 0, 1),
  Date.UTC(2027, 0, 18),
  Date.UTC(2027, 1, 15),
  Date.UTC(2027, 2, 26),
  Date.UTC(2027, 4, 31),
  Date.UTC(2027, 5, 18),
  Date.UTC(2027, 6, 5),
  Date.UTC(2027, 8, 6),
  Date.UTC(2027, 10, 25),
  Date.UTC(2027, 11, 24),
];

export const MARKET_CLOCK_FORMAT: Intl.DateTimeFormatOptions = {
  timeZone: MARKET_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  hourCycle: 'h23',
};

export const WEEKDAY_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
};

// The free plan serves consolidated (SIP) data only when it is at least 15 minutes old.
export const SIP_DELAY_MS = 16 * MS_PER_MINUTE;
// Margin after the bell for the closing auction print to reach the daily bar.
export const CLOSE_SETTLE_MS = 5 * MS_PER_MINUTE;
export const DAILY_BARS_LOOKBACK_MS = 10 * MS_PER_DAY;

export const APP_STATE_CHANGE_EVENT = 'change';
export const APP_STATE_ACTIVE = 'active';
export const BACK_PRESS_EVENT = 'hardwareBackPress';

export const PRICE_FORMAT: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

// Sub-dollar stocks need more precision to show any movement.
export const SUB_DOLLAR_PRICE_FORMAT: Intl.NumberFormatOptions = {
  ...PRICE_FORMAT,
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
};
