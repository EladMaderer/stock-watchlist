import {
  includes,
  isArray,
  isFinite,
  isNumber,
  isPlainObject,
  isString,
  max,
  some,
  take,
  uniq,
  without,
  zipObject,
} from 'lodash';
import { MAX_SYMBOLS, STALE_AFTER_MS } from '../constants/Constants';
import { AddSymbolError, ConnectionStatus, QuoteErrorReason, QuoteStatus } from '../constants/Enums';
import { AddSymbolResult, QuoteQuerySnapshot, QuotesView, QuoteState } from '../types/types';

const SYMBOL_PATTERN = /^[A-Z]{1,5}(\.[A-Z]{1,2})?$/;

export const isRecord = (value: unknown): value is Record<string, unknown> => isPlainObject(value);

export const isFiniteNumber = (value: unknown): value is number => isNumber(value) && isFinite(value);

export const isValidSymbol = (symbol: string): boolean => SYMBOL_PATTERN.test(symbol);

const isQuoteErrorReason = (value: string): value is QuoteErrorReason =>
  includes(Object.values(QuoteErrorReason), value);

const NON_RETRYABLE_REASONS: readonly QuoteErrorReason[] = [
  QuoteErrorReason.InvalidSymbol,
  QuoteErrorReason.NotFound,
  QuoteErrorReason.NotAvailable,
];

export const createQuoteError = (reason: QuoteErrorReason): Error => new Error(reason);

export const getQuoteErrorReason = (error: unknown): QuoteErrorReason | null =>
  error instanceof Error && isQuoteErrorReason(error.message) ? error.message : null;

export const isRetryableError = (error: unknown): boolean => {
  const reason = getQuoteErrorReason(error);

  return reason !== null && !includes(NON_RETRYABLE_REASONS, reason);
};

export const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

export const normalizeSymbol = (input: string): string => input.trim().toUpperCase();

export const addSymbol = (symbols: readonly string[], input: string): AddSymbolResult => {
  const symbol = normalizeSymbol(input);

  if (!isValidSymbol(symbol)) {
    return { ok: false, error: AddSymbolError.Invalid };
  }

  if (includes(symbols, symbol)) {
    return { ok: false, error: AddSymbolError.Duplicate };
  }

  if (symbols.length >= MAX_SYMBOLS) {
    return { ok: false, error: AddSymbolError.ListFull };
  }

  return { ok: true, symbol, symbols: [...symbols, symbol] };
};

export const removeSymbol = (symbols: readonly string[], symbol: string): string[] => without(symbols, symbol);

export const isStale = (lastUpdatedAt: number, now: number): boolean => now - lastUpdatedAt > STALE_AFTER_MS;

export const parseJson = (text: string | null): unknown => {
  if (text === null) {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

// Keeps the valid entries of a stored list. Null means nothing usable was stored.
export const parseWatchlist = (raw: unknown): string[] | null => {
  if (!isArray(raw)) {
    return null;
  }

  const symbols = raw.filter((item): item is string => isString(item) && isValidSymbol(item));

  return take(uniq(symbols), MAX_SYMBOLS);
};

export const toQuoteState = (result: QuoteQuerySnapshot, now: number): QuoteState => {
  if (result.data !== undefined) {
    const isRefreshFailing = result.isError || result.failureCount > 0;

    return {
      status: QuoteStatus.Success,
      quote: result.data,
      isStale: isRefreshFailing || result.isPaused || isStale(result.dataUpdatedAt, now),
    };
  }

  if (result.isError) {
    return { status: QuoteStatus.Error, reason: getQuoteErrorReason(result.error) ?? QuoteErrorReason.Server };
  }

  return { status: QuoteStatus.Loading };
};

const isFailingRecoverably = (result: QuoteQuerySnapshot): boolean =>
  result.failureCount > 0 && !result.isPaused && isRetryableError(result.failureReason);

export const toQuotesView = (symbols: string[], results: QuoteQuerySnapshot[], now: number): QuotesView => {
  const updateTimes = results.filter((result) => result.data !== undefined).map((result) => result.dataUpdatedAt);

  return {
    states: zipObject(
      symbols,
      results.map((result) => toQuoteState(result, now)),
    ),
    lastUpdatedAt: max(updateTimes) ?? null,
    isApiFailing: some(results, isFailingRecoverably),
  };
};

export const getConnectionStatus = (isOnline: boolean, isApiFailing: boolean): ConnectionStatus => {
  if (!isOnline) {
    return ConnectionStatus.Offline;
  }

  return isApiFailing ? ConnectionStatus.ApiFailing : ConnectionStatus.Online;
};
