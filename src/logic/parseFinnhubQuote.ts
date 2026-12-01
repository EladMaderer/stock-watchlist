import { FinnhubQuoteKind } from '../constants/Enums';
import { FinnhubQuoteResult } from '../types/types';
import { isFiniteNumber, isRecord } from './utils';

// Finnhub answers an unknown symbol with 200 and a price of 0.
export const parseFinnhubQuote = (symbol: string, raw: unknown): FinnhubQuoteResult => {
  if (!isRecord(raw)) {
    return { kind: FinnhubQuoteKind.Invalid };
  }

  const { c: price, dp: changePercent, t: quoteTimeSeconds } = raw;

  if (price === 0) {
    return { kind: FinnhubQuoteKind.NotFound };
  }

  if (
    !isFiniteNumber(price) ||
    price < 0 ||
    !isFiniteNumber(changePercent) ||
    !isFiniteNumber(quoteTimeSeconds)
  ) {
    return { kind: FinnhubQuoteKind.Invalid };
  }

  return {
    kind: FinnhubQuoteKind.Quote,
    quote: { symbol, price, changePercent, quoteTime: quoteTimeSeconds * 1000 },
  };
};
