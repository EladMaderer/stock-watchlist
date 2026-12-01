import { Api } from '../src/constants/Api';
import { UPSTREAM_TIMEOUT_MS } from '../src/constants/Constants';
import { HttpStatus, QuoteErrorReason } from '../src/constants/Enums';
import { parseAlpacaSnapshot } from '../src/logic/parseAlpacaSnapshot';
import { isValidSymbol, readJson } from '../src/logic/utils';
import { AlpacaKeys } from '../src/types/types';

const errorResponse = (status: HttpStatus, reason: QuoteErrorReason): Response =>
  Response.json({ error: reason }, { status });

const isTimeout = (error: unknown): boolean =>
  error instanceof DOMException && error.name === Api.timeoutErrorName;

const readAlpacaKeys = (): AlpacaKeys | null => {
  const keyId = process.env.ALPACA_API_KEY_ID;
  const secretKey = process.env.ALPACA_API_SECRET_KEY;

  return keyId && secretKey ? { keyId, secretKey } : null;
};

const fetchAlpacaSnapshot = (symbol: string, keys: AlpacaKeys): Promise<Response> => {
  const url = new URL(Api.alpacaSnapshotUrl(symbol));

  url.searchParams.set(Api.params.feed, Api.alpacaFeed);

  return fetch(url, {
    headers: {
      [Api.headers.alpacaKeyId]: keys.keyId,
      [Api.headers.alpacaSecretKey]: keys.secretKey,
    },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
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

  const quote = parseAlpacaSnapshot(symbol, await readJson(upstream));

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
