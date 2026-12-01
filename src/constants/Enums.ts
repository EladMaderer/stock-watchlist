export enum QuoteErrorReason {
  NotFound = 'notFound',
  RateLimited = 'rateLimited',
  Timeout = 'timeout',
  Network = 'network',
  Server = 'server',
  InvalidResponse = 'invalidResponse',
}

export enum QuoteStatus {
  Loading = 'loading',
  Error = 'error',
  Success = 'success',
}

export enum ConnectionStatus {
  Online = 'online',
  Offline = 'offline',
  ApiFailing = 'apiFailing',
}

export enum FinnhubQuoteKind {
  Quote = 'quote',
  NotFound = 'notFound',
  Invalid = 'invalid',
}
