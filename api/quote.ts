import { Api } from '../src/constants/Api';
import { UPSTREAM_TIMEOUT_MS } from '../src/constants/Constants';
import { FinnhubQuoteKind, HttpStatus, QuoteErrorReason } from '../src/constants/Enums';
import { parseFinnhubQuote } from '../src/logic/parseFinnhubQuote';
import { isValidSymbol, readJson } from '../src/logic/utils';

const errorResponse = (status: HttpStatus, reason: QuoteErrorReason): Response =>
  Response.json({ error: reason }, { status });

const isTimeout = (error: unknown): boolean =>
  error instanceof DOMException && error.name === Api.timeoutErrorName;

const fetchFinnhub = (symbol: string, apiKey: string): Promise<Response> => {
  const url = new URL(Api.finnhubQuoteUrl);

  url.searchParams.set(Api.params.symbol, symbol);

  return fetch(url, {
    headers: { [Api.headers.finnhubToken]: apiKey },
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

  const apiKey = process.env.FINNHUB_API_KEY;

  if (!apiKey) {
    console.error(Api.logs.missingKey);

    return errorResponse(HttpStatus.InternalServerError, QuoteErrorReason.Server);
  }

  let upstream: Response;

  try {
    upstream = await fetchFinnhub(symbol, apiKey);
  } catch (error) {
    console.warn(Api.logs.upstreamFailed, symbol, error);

    return isTimeout(error)
      ? errorResponse(HttpStatus.GatewayTimeout, QuoteErrorReason.Timeout)
      : errorResponse(HttpStatus.BadGateway, QuoteErrorReason.Network);
  }

  if (upstream.status === HttpStatus.Forbidden) {
    return errorResponse(HttpStatus.Forbidden, QuoteErrorReason.NotAvailable);
  }

  if (upstream.status === HttpStatus.TooManyRequests) {
    console.warn(Api.logs.rateLimited, symbol);

    return errorResponse(HttpStatus.TooManyRequests, QuoteErrorReason.RateLimited);
  }

  if (!upstream.ok) {
    console.error(Api.logs.upstreamStatus, upstream.status);

    return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.Server);
  }

  const raw = await readJson(upstream);
  const result = parseFinnhubQuote(symbol, raw);

  switch (result.kind) {
    case FinnhubQuoteKind.NotFound:
      return errorResponse(HttpStatus.NotFound, QuoteErrorReason.NotFound);
    case FinnhubQuoteKind.Invalid:
      return errorResponse(HttpStatus.BadGateway, QuoteErrorReason.InvalidResponse);
    case FinnhubQuoteKind.Quote:
      return Response.json(result.quote, {
        headers: { [Api.headers.cacheControl]: Api.cacheControlValue },
      });
  }
};

const handleWithCors = async (request: Request): Promise<Response> => {
  const response = await handleQuote(request);

  response.headers.set(Api.headers.allowOrigin, Api.anyOrigin);

  return response;
};

export default { fetch: handleWithCors };
