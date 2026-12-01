import { QuoteErrorReason } from '../../src/constants/Enums';
import {
  createQuoteError,
  getQuoteErrorReason,
  isFiniteNumber,
  isRecord,
  isValidSymbol,
  readJson,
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
