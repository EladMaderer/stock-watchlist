import { CDN_CACHE_SECONDS } from './Constants';
import { Strings } from './Strings';

export const Api = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? Strings.empty,
  quotePath: '/api/quote',
  finnhubQuoteUrl: 'https://finnhub.io/api/v1/quote',
  methods: {
    get: 'GET',
  },
  params: {
    symbol: 'symbol',
  },
  headers: {
    allow: 'Allow',
    allowOrigin: 'Access-Control-Allow-Origin',
    cacheControl: 'Cache-Control',
    finnhubToken: 'X-Finnhub-Token',
  },
  anyOrigin: '*',
  cacheControlValue: `public, max-age=0, s-maxage=${CDN_CACHE_SECONDS}`,
  timeoutErrorName: 'TimeoutError',
  logs: {
    missingKey: 'FINNHUB_API_KEY is not set',
    upstreamStatus: 'Finnhub responded with status',
    rateLimited: 'Finnhub rate limit hit for',
    upstreamFailed: 'Finnhub request failed for',
  },
} as const;
