import { CDN_CACHE_SECONDS } from './Constants';
import { Strings } from './Strings';

export const Api = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? Strings.empty,
  quotePath: '/api/quote',
  alpacaSnapshotUrl: (symbol: string) =>
    `https://data.alpaca.markets/v2/stocks/${encodeURIComponent(symbol)}/snapshot`,
  alpacaDailyBarsUrl: (symbol: string) =>
    `https://data.alpaca.markets/v2/stocks/${encodeURIComponent(symbol)}/bars`,
  methods: {
    get: 'GET',
  },
  params: {
    symbol: 'symbol',
    feed: 'feed',
    timeframe: 'timeframe',
    start: 'start',
    end: 'end',
  },
  alpacaFeed: 'iex',
  alpacaClosingFeed: 'sip',
  alpacaDailyTimeframe: '1Day',
  headers: {
    allow: 'Allow',
    allowOrigin: 'Access-Control-Allow-Origin',
    cacheControl: 'Cache-Control',
    alpacaKeyId: 'APCA-API-KEY-ID',
    alpacaSecretKey: 'APCA-API-SECRET-KEY',
  },
  anyOrigin: '*',
  cacheControlValue: `public, max-age=0, s-maxage=${CDN_CACHE_SECONDS}`,
  timeoutErrorName: 'TimeoutError',
  logs: {
    missingKeys: 'ALPACA_API_KEY_ID or ALPACA_API_SECRET_KEY is not set',
    upstreamStatus: 'Alpaca responded with status',
    rateLimited: 'Alpaca rate limit hit for',
    upstreamFailed: 'Alpaca request failed for',
    closeFailed: 'Consolidated close unavailable, using the IEX close for',
  },
} as const;
