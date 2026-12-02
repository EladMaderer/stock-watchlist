import { Api } from '../src/constants/Api';
import { DAILY_BARS_LOOKBACK_MS, SIP_DELAY_MS, UPSTREAM_TIMEOUT_MS } from '../src/constants/Constants';
import { HttpStatus, QuoteErrorReason } from '../src/constants/Enums';
import { getLatestSessionDay, isCloseFinal, toMarketDay } from '../src/logic/market';
import {
  parseAlpacaSnapshot,
  parseDailyBars,
  pickPreviousClose,
  toClosedQuote,
  toQuote,
} from '../src/logic/parseAlpacaSnapshot';
import { isValidSymbol, readJson } from '../src/logic/utils';
import { AlpacaKeys, CachedBars, DailyBar, Quote } from '../src/types/types';

// Daily closes change about twice a day, so a warm instance keeps them instead of asking Alpaca on every cache miss.
const cachedBars = new Map<string, CachedBars>();

const errorResponse = (status: HttpStatus, reason: QuoteErrorReason): Response =>
  Response.json({ error: reason }, { status });

const isTimeout = (error: unknown): boolean => error instanceof DOMException && error.name === Api.timeoutErrorName;

const readAlpacaKeys = (): AlpacaKeys | null => {
  const keyId = process.env.ALPACA_API_KEY_ID;
  const secretKey = process.env.ALPACA_API_SECRET_KEY;

  return keyId && secretKey ? { keyId, secretKey } : null;
};

const fetchAlpaca = (url: URL, keys: AlpacaKeys): Promise<Response> =>
  fetch(url, {
    headers: {
      [Api.headers.alpacaKeyId]: keys.keyId,
      [Api.headers.alpacaSecretKey]: keys.secretKey,
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });

const fetchAlpacaSnapshot = (symbol: string, keys: AlpacaKeys): Promise<Response> => {
  const url = new URL(Api.alpacaSnapshotUrl(symbol));

  url.searchParams.set(Api.params.feed, Api.alpacaFeed);

  return fetchAlpaca(url, keys);
};

const fetchDailyBars = (symbol: string, keys: AlpacaKeys, now: number): Promise<Response> => {
  const url = new URL(Api.alpacaDailyBarsUrl(symbol));

  url.searchParams.set(Api.params.timeframe, Api.alpacaDailyTimeframe);
  url.searchParams.set(Api.params.feed, Api.alpacaClosingFeed);
  url.searchParams.set(Api.params.start, new Date(now - DAILY_BARS_LOOKBACK_MS).toISOString());
  url.searchParams.set(Api.params.end, new Date(now - SIP_DELAY_MS).toISOString());

  return fetchAlpaca(url, keys);
};

// The bars only change when a session starts or its close becomes final, so that pair is the cache key.
const readDailyBars = async (
  symbol: string,
  keys: AlpacaKeys,
  now: number,
  sessionDay: number,
  isFinal: boolean,
): Promise<DailyBar[] | null> => {
  const cached = cachedBars.get(symbol);

  if (cached?.sessionDay === sessionDay && cached.isCloseFinal === isFinal) {
    return cached.bars;
  }

  try {
    const response = await fetchDailyBars(symbol, keys, now);
    const bars = response.ok ? parseDailyBars(await readJson(response)) : null;

    if (bars === null) {
      console.warn(Api.logs.closeFailed, symbol, response.status);

      return null;
    }

    cachedBars.set(symbol, { sessionDay, isCloseFinal: isFinal, bars });

    return bars;
  } catch (error) {
    console.warn(Api.logs.closeFailed, symbol, error);

    return null;
  }
};

const quoteResponse = (quote: Quote): Response =>
  Response.json(quote, {
    headers: { [Api.headers.cacheControl]: Api.cacheControlValue },
  });

const handleQuote = async (request: Request): Promise<Response> => {
  if (request.method !== Api.methods.get) {
    return new Response(null, {
      status: HttpStatus.MethodNotAllowed,
      headers: { [Api.headers.allow]: Api.methods.get },
    });
  }

  const symbol = new URL(request.url).searchParams.get(Api.params.symbol);

  if (symbol === null || !isValidSymbol(symbol)) {
    return errorResponse(HttpStatus.BadRequest, QuoteErrorReason.InvalidSymbol);
  }

  const keys = readAlpacaKeys();

  if (keys === null) {
    console.error(Api.logs.missingKeys);

    return errorResponse(HttpStatus.InternalServerError, QuoteErrorReason.Server);
  }

  let upstream: Response;

  try {
    upstream = await fetchAlpacaSnapshot(symbol, keys);
  } catch (error) {
    console.warn(Api.logs.upstreamFailed, symbol, error);

    return isTimeout(error)
      ? errorResponse(HttpStatus.GatewayTimeout, QuoteErrorReason.Timeout)
      : errorResponse(HttpStatus.BadGateway, QuoteErrorReason.Network);
  }

  if (upstream.status === HttpStatus.NotFound) {
    return errorResponse(HttpStatus.NotFound, QuoteErrorReason.NotFound);
  }

  if (upstream.status === HttpStatus.TooManyRequests) {
    console.warn(Api.logs.rateLimited, symbol);

    return errorResponse(HttpStatus.TooManyRequests, QuoteErrorReason.RateLimited);
  }

  if (!upstream.ok) {
    console.error(Api.logs.upstreamStatus, upstream.status);

    return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.Server);
  }

  const snapshot = parseAlpacaSnapshot(await readJson(upstream));

  if (snapshot === null) {
    return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.InvalidResponse);
  }

  const now = Date.now();
  const sessionDay = getLatestSessionDay(now);
  const isFinal = isCloseFinal(sessionDay, now);
  const bars = await readDailyBars(symbol, keys, now, sessionDay, isFinal);
  const closedQuote = isFinal && bars !== null ? toClosedQuote(symbol, bars, sessionDay) : null;

  if (closedQuote !== null) {
    return quoteResponse(closedQuote);
  }

  const consolidatedClose = bars === null ? null : pickPreviousClose(bars, toMarketDay(snapshot.tradeTime));

  if (bars !== null && consolidatedClose === null) {
    console.warn(Api.logs.closeFailed, symbol);
  }

  const quote = toQuote(symbol, snapshot, consolidatedClose ?? snapshot.iexPreviousClose);

  if (quote === null) {
    return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.InvalidResponse);
  }

  return quoteResponse(quote);
};

const handleWithCors = async (request: Request): Promise<Response> => {
  const response = await handleQuote(request);

  response.headers.set(Api.headers.allowOrigin, Api.anyOrigin);

  return response;
};

export default { fetch: handleWithCors };
