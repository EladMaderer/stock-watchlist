export interface Quote {
  symbol: string;
  price: number;
  changePercent: number;
  quoteTime: number;
}

export type QuoteErrorReason =
  | 'notFound'
  | 'rateLimited'
  | 'timeout'
  | 'network'
  | 'server'
  | 'invalidResponse';

// 'error' only when there is no quote to show. A failed refresh keeps the last quote, marked stale.
export type QuoteState =
  | { status: 'loading' }
  | { status: 'error'; reason: QuoteErrorReason }
  | { status: 'success'; quote: Quote; isStale: boolean };

export type ConnectionStatus = 'online' | 'offline' | 'apiFailing';
