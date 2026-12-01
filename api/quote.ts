import { Api } from '../src/constants/Api';
import { DAILY_BARS_LOOKBACK_MS, SIP_DELAY_MS, UPSTREAM_TIMEOUT_MS } from '../src/constants/Constants';
import { HttpStatus, QuoteErrorReason } from '../src/constants/Enums';
import { toMarketDay } from '../src/logic/market';
import { parseAlpacaSnapshot, parseDailyBars, pickPreviousClose, toQuote } from '../src/logic/parseAlpacaSnapshot';
import { isValidSymbol, readJson } from '../src/logic/utils';
import { AlpacaKeys, CachedClose } from '../src/types/types';

// A previous close changes once a day, so a warm instance keeps it instead of asking Alpaca on every cache miss.
const cachedCloses = new Map<string, CachedClose>();

const errorResponse = (status: HttpStatus, reason: QuoteErrorReason): Response =>
  Response.json({ error: reason }, { status });

const isTimeout = (error: unknown): boolean =>
  error instanceof DOMException && error.name === Api.timeoutErrorName;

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

// The official consolidated close of the trading day before the trade, or null if Alpaca can't provide it.
const readConsolidatedClose = async (symbol: string, tradeDay: number, keys: AlpacaKeys): Promise<number | null> => {
  const cached = cachedCloses.get(symbol);

  if (cached?.tradeDay === tradeDay) {
    return cached.close;
  }

  try {
    const response = await fetchDailyBars(symbol, keys, Date.now());
    const bars = response.ok ? parseDailyBars(await readJson(response)) : null;
    const close = bars === null ? null : pickPreviousClose(bars, tradeDay);

    if (close === null) {
      console.warn(Api.logs.closeFailed, symbol, response.status);

      return null;
    }

    cachedCloses.set(symbol, { tradeDay, close });

    return close;
  } catch (error) {
    console.warn(Api.logs.closeFailed, symbol, error);

    return null;
  }
};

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

  const consolidatedClose = await readConsolidatedClose(symbol, toMarketDay(snapshot.tradeTime), keys);
  const quote = toQuote(symbol, snapshot, consolidatedClose ?? snapshot.iexPreviousClose);

  if (quote === null) {
    return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.InvalidResponse);
  }

  return Response.json(quote, {
    headers: { [Api.headers.cacheControl]: Api.cacheControlValue },
  });
};

const handleWithCors = async (request: Request): Promise<Response> => {
  const response = await handleQuote(request);

  response.headers.set(Api.headers.allowOrigin, Api.anyOrigin);

  return response;
};

export default { fetch: handleWithCors };
