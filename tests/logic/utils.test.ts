import { AddSymbolError, QuoteErrorReason } from '../../src/constants/Enums';
import {
  addSymbol,
  createQuoteError,
  getQuoteErrorReason,
  isFiniteNumber,
  isRecord,
  isRetryableError,
  isStale,
  isValidSymbol,
  normalizeSymbol,
  parseJson,
  parseWatchlist,
  readJson,
  removeSymbol,
} from '../../src/logic/utils';

describe('createQuoteError / getQuoteErrorReason', () => {
  it('round-trips every reason', () => {
    Object.values(QuoteErrorReason).forEach((reason) => {
      expect(getQuoteErrorReason(createQuoteError(reason))).toBe(reason);
    });
  });

  it.each([
    ['a plain Error', new Error('boom')],
    ['a TypeError', new TypeError('fetch failed')],
    ['a string', 'notFound'],
    ['null', null],
  ])('returns null for %s', (_label, error) => {
    expect(getQuoteErrorReason(error)).toBeNull();
  });
});

describe('isRecord', () => {
  it.each([
    [{}, true],
    [{ a: 1 }, true],
    [null, false],
    [undefined, false],
    [[], false],
    ['text', false],
    [42, false],
  ])('%p -> %p', (value, expected) => {
    expect(isRecord(value)).toBe(expected);
  });
});

describe('isFiniteNumber', () => {
  it.each([
    [0, true],
    [-1.5, true],
    [261.74, true],
    [NaN, false],
    [Infinity, false],
    ['1', false],
    [null, false],
    [undefined, false],
  ])('%p -> %p', (value, expected) => {
    expect(isFiniteNumber(value)).toBe(expected);
  });
});

describe('isValidSymbol', () => {
  it.each([
    ['AAPL', true],
    ['A', true],
    ['GOOGL', true],
    ['BRK.B', true],
    ['', false],
    ['aapl', false],
    ['TOOLONG', false],
    ['AA PL', false],
    ['BRK.', false],
    ['1234', false],
    ['AAPL;DROP', false],
    ['../etc', false],
  ])('%p -> %p', (symbol, expected) => {
    expect(isValidSymbol(symbol)).toBe(expected);
  });
});

describe('readJson', () => {
  it('parses a JSON body', async () => {
    expect(await readJson(new Response('{"a":1}'))).toEqual({ a: 1 });
  });

  it.each([
    ['an HTML body', '<html>'],
    ['an empty body', ''],
  ])('returns null for %s', async (_label, body) => {
    expect(await readJson(new Response(body))).toBeNull();
  });
});

describe('normalizeSymbol', () => {
  it.each([
    ['aapl', 'AAPL'],
    ['  msft ', 'MSFT'],
    ['brk.b', 'BRK.B'],
    ['', ''],
  ])('%p -> %p', (input, expected) => {
    expect(normalizeSymbol(input)).toBe(expected);
  });
});

describe('addSymbol', () => {
  const six = ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'TSLA'];
  const full = [...six, 'META', 'NFLX'];

  it('adds a normalized symbol at the end', () => {
    expect(addSymbol(six, ' meta ')).toEqual({ ok: true, symbol: 'META', symbols: [...six, 'META'] });
  });

  it('does not change the input list', () => {
    const list = ['AAPL'];

    addSymbol(list, 'MSFT');

    expect(list).toEqual(['AAPL']);
  });

  it.each([
    ['empty input', six, '', AddSymbolError.Invalid],
    ['spaces only', six, '   ', AddSymbolError.Invalid],
    ['digits', six, '1234', AddSymbolError.Invalid],
    ['too long', six, 'TOOLONG', AddSymbolError.Invalid],
    ['already in the list', six, 'aapl', AddSymbolError.Duplicate],
    ['a full list', full, 'ORCL', AddSymbolError.ListFull],
    ['a duplicate in a full list', full, 'AAPL', AddSymbolError.Duplicate],
  ])('rejects %s', (_label, symbols, input, error) => {
    expect(addSymbol(symbols, input)).toEqual({ ok: false, error });
  });
});

describe('removeSymbol', () => {
  it.each([
    [['AAPL', 'MSFT', 'NVDA'], 'MSFT', ['AAPL', 'NVDA']],
    [['AAPL'], 'AAPL', []],
    [['AAPL', 'MSFT'], 'TSLA', ['AAPL', 'MSFT']],
    [[], 'AAPL', []],
  ])('%p minus %p -> %p', (symbols, symbol, expected) => {
    expect(removeSymbol(symbols, symbol)).toEqual(expected);
  });
});

describe('isStale', () => {
  const now = 1_000_000;

  it.each([
    ['just updated', now, false],
    ['updated 10 s ago', now - 10_000, false],
    ['exactly at the limit', now - 30_000, false],
    ['just past the limit', now - 30_001, true],
    ['updated a minute ago', now - 60_000, true],
  ])('%s -> %p', (_label, lastUpdatedAt, expected) => {
    expect(isStale(lastUpdatedAt, now)).toBe(expected);
  });
});

describe('isRetryableError', () => {
  it.each([
    [QuoteErrorReason.Server, true],
    [QuoteErrorReason.RateLimited, true],
    [QuoteErrorReason.Timeout, true],
    [QuoteErrorReason.Network, true],
    [QuoteErrorReason.InvalidResponse, true],
    [QuoteErrorReason.NotFound, false],
    [QuoteErrorReason.NotAvailable, false],
    [QuoteErrorReason.InvalidSymbol, false],
  ])('%p -> %p', (reason, expected) => {
    expect(isRetryableError(createQuoteError(reason))).toBe(expected);
  });

  it('does not retry errors that carry no reason', () => {
    expect(isRetryableError(new Error('aborted'))).toBe(false);
  });
});

describe('parseJson', () => {
  it.each([
    ['["AAPL"]', ['AAPL']],
    ['{"a":1}', { a: 1 }],
    ['not json', null],
    ['', null],
    [null, null],
  ])('%p -> %p', (text, expected) => {
    expect(parseJson(text)).toEqual(expected);
  });
});

describe('parseWatchlist', () => {
  it.each([
    ['a valid list', ['AAPL', 'MSFT'], ['AAPL', 'MSFT']],
    ['an empty list, which is a real choice', [], []],
    ['invalid entries dropped', ['AAPL', 'bad', 42, null, 'MSFT'], ['AAPL', 'MSFT']],
    ['duplicates removed', ['AAPL', 'AAPL', 'MSFT'], ['AAPL', 'MSFT']],
    ['capped at the maximum', ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'], ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']],
    ['not an array', { symbols: ['AAPL'] }, null],
    ['nothing stored', null, null],
  ])('%s', (_label, raw, expected) => {
    expect(parseWatchlist(raw)).toEqual(expected);
  });
});
