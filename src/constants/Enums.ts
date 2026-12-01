export enum HttpStatus {
  Ok = 200,
  BadRequest = 400,
  Forbidden = 403,
  NotFound = 404,
  MethodNotAllowed = 405,
  TooManyRequests = 429,
  InternalServerError = 500,
  BadGateway = 502,
  GatewayTimeout = 504,
}

export enum QuoteErrorReason {
  InvalidSymbol = 'invalidSymbol',
  NotFound = 'notFound',
  NotAvailable = 'notAvailable',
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

export enum AddSymbolError {
  Invalid = 'invalid',
  Duplicate = 'duplicate',
  ListFull = 'listFull',
}

export enum PriceDirection {
  Up = 'up',
  Down = 'down',
  Flat = 'flat',
}

export enum EmptyReason {
  NoSymbols = 'noSymbols',
  OfflineNoData = 'offlineNoData',
}
