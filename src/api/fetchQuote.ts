import { Api } from '../constants/Api';
import { REQUEST_TIMEOUT_MS } from '../constants/Constants';
import { HttpStatus, QuoteErrorReason } from '../constants/Enums';
import { parseQuote } from '../logic/parseQuote';
import { createQuoteError, readJson } from '../logic/utils';
import { Quote } from '../types/types';

const REASON_BY_STATUS: Partial<Record<number, QuoteErrorReason>> = {
  [HttpStatus.BadRequest]: QuoteErrorReason.InvalidSymbol,
  [HttpStatus.Forbidden]: QuoteErrorReason.NotAvailable,
  [HttpStatus.NotFound]: QuoteErrorReason.NotFound,
  [HttpStatus.TooManyRequests]: QuoteErrorReason.RateLimited,
  [HttpStatus.GatewayTimeout]: QuoteErrorReason.Timeout,
};

const buildQuoteUrl = (symbol: string): string =>
  `${Api.baseUrl}${Api.quotePath}?${Api.params.symbol}=${encodeURIComponent(symbol)}`;

export const fetchQuote = async (symbol: string, signal: AbortSignal): Promise<Quote> => {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);

  let response: Response;

  try {
    response = await fetch(buildQuoteUrl(symbol), { signal: AbortSignal.any([signal, timeoutSignal]) });
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw createQuoteError(QuoteErrorReason.Timeout);
    }

    // Cancelled by the caller: not a failure to report.
    if (signal.aborted) {
      throw error;
    }

    throw createQuoteError(QuoteErrorReason.Network);
  }

  if (!response.ok) {
    throw createQuoteError(REASON_BY_STATUS[response.status] ?? QuoteErrorReason.Server);
  }

  const body = await readJson(response);
  const quote = parseQuote(body);

  if (quote === null) {
    throw createQuoteError(QuoteErrorReason.InvalidResponse);
  }

  return quote;
};
