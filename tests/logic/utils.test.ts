import { MAX_SYMBOLS } from '../../src/constants/Constants';
import { AddSymbolError, ConnectionStatus, QuoteErrorReason, QuoteStatus } from '../../src/constants/Enums';
import {
  addSymbol,
  createQuoteError,
  getConnectionStatus,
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
  toQuotesView,
  toQuoteState,
} from '../../src/logic/utils';
import { QuoteQuerySnapshot } from '../../src/types/types';

const LETTER_A = 65;

// Valid one-letter symbols: A, B, C...
const symbolsOfLength = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => String.fromCharCode(LETTER_A + index));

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
  const full = symbolsOfLength(MAX_SYMBOLS);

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
    ['a duplicate in a full list', full, 'a', AddSymbolError.Duplicate],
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
    ['capped at the maximum', symbolsOfLength(MAX_SYMBOLS + 1), symbolsOfLength(MAX_SYMBOLS)],
    ['not an array', { symbols: ['AAPL'] }, null],
    ['nothing stored', null, null],
  ])('%s', (_label, raw, expected) => {
    expect(parseWatchlist(raw)).toEqual(expected);
  });
});

const NOW = 1_000_000;
const quote = { symbol: 'AAPL', price: 261.74, changePercent: 0.88, quoteTime: NOW - 60_000 };

const snapshot = (overrides: Partial<QuoteQuerySnapshot> = {}): QuoteQuerySnapshot => ({
  data: undefined,
  dataUpdatedAt: 0,
  error: null,
  isError: false,
  isPaused: false,
  failureCount: 0,
  failureReason: null,
  ...overrides,
});

const fresh = { data: quote, dataUpdatedAt: NOW - 5_000 };
const serverError = createQuoteError(QuoteErrorReason.Server);

describe('toQuoteState', () => {
  it.each([
    ['nothing yet', snapshot(), { status: QuoteStatus.Loading }],
    ['offline with nothing yet', snapshot({ isPaused: true }), { status: QuoteStatus.Loading }],
    ['a fresh quote', snapshot(fresh), { status: QuoteStatus.Success, quote, isStale: false }],
    [
      'a quote older than 30 s',
      snapshot({ data: quote, dataUpdatedAt: NOW - 31_000 }),
      { status: QuoteStatus.Success, quote, isStale: true },
    ],
    [
      'a quote while offline',
      snapshot({ ...fresh, isPaused: true }),
      { status: QuoteStatus.Success, quote, isStale: true },
    ],
    [
      'a quote whose refresh is retrying',
      snapshot({ ...fresh, failureCount: 1, failureReason: serverError }),
      { status: QuoteStatus.Success, quote, isStale: true },
    ],
    [
      'a quote whose refresh failed',
      snapshot({ ...fresh, isError: true, error: serverError }),
      { status: QuoteStatus.Success, quote, isStale: true },
    ],
    [
      'no quote and not found',
      snapshot({ isError: true, error: createQuoteError(QuoteErrorReason.NotFound) }),
      { status: QuoteStatus.Error, reason: QuoteErrorReason.NotFound },
    ],
    [
      'no quote and an unknown error',
      snapshot({ isError: true, error: new Error('boom') }),
      { status: QuoteStatus.Error, reason: QuoteErrorReason.Server },
    ],
  ])('%s', (_label, result, expected) => {
    expect(toQuoteState(result, NOW)).toEqual(expected);
  });
});

describe('toQuotesView', () => {
  it('keys each state by its symbol', () => {
    const view = toQuotesView(['AAPL', 'MSFT'], [snapshot(fresh), snapshot()], NOW);

    expect(view.states).toEqual({
      AAPL: { status: QuoteStatus.Success, quote, isStale: false },
      MSFT: { status: QuoteStatus.Loading },
    });
  });

  it.each([
    ['no quotes', [snapshot(), snapshot()], null],
    [
      'the newest update time',
      [snapshot({ data: quote, dataUpdatedAt: 100 }), snapshot({ data: quote, dataUpdatedAt: 300 })],
      300,
    ],
  ])('lastUpdatedAt with %s', (_label, results, expected) => {
    expect(toQuotesView(['A', 'B'], results, NOW).lastUpdatedAt).toBe(expected);
  });

  it.each([
    ['everything fine', [snapshot(fresh)], false],
    ['a recoverable failure', [snapshot({ failureCount: 1, failureReason: serverError })], true],
    [
      'a rate limit',
      [snapshot({ failureCount: 2, failureReason: createQuoteError(QuoteErrorReason.RateLimited) })],
      true,
    ],
    [
      'a symbol not found, which is not an API problem',
      [snapshot({ failureCount: 1, failureReason: createQuoteError(QuoteErrorReason.NotFound) })],
      false,
    ],
    [
      'paused while offline, which is the offline banner instead',
      [snapshot({ failureCount: 1, failureReason: serverError, isPaused: true })],
      false,
    ],
  ])('isApiFailing with %s', (_label, results, expected) => {
    expect(toQuotesView(['AAPL'], results, NOW).isApiFailing).toBe(expected);
  });
});

describe('getConnectionStatus', () => {
  it.each([
    [true, false, ConnectionStatus.Online],
    [true, true, ConnectionStatus.ApiFailing],
    [false, false, ConnectionStatus.Offline],
    [false, true, ConnectionStatus.Offline],
  ])('online %p, API failing %p -> %p', (isOnline, isApiFailing, expected) => {
    expect(getConnectionStatus(isOnline, isApiFailing)).toBe(expected);
  });
});
