import { AddSymbolError, FinnhubQuoteKind, QuoteErrorReason, QuoteStatus } from '../constants/Enums';

export type Quote = {
  symbol: string;
  price: number;
  changePercent: number;
  quoteTime: number;
};

// Error only when there is no quote to show. A failed refresh keeps the last quote, marked stale.
export type QuoteState =
  | { status: QuoteStatus.Loading }
  | { status: QuoteStatus.Error; reason: QuoteErrorReason }
  | { status: QuoteStatus.Success; quote: Quote; isStale: boolean };

export type FinnhubQuoteResult =
  | { kind: FinnhubQuoteKind.Quote; quote: Quote }
  | { kind: FinnhubQuoteKind.NotFound }
  | { kind: FinnhubQuoteKind.Invalid };

export type AddSymbolResult =
  | { ok: true; symbol: string; symbols: string[] }
  | { ok: false; error: AddSymbolError };
