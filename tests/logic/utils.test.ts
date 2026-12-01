import { isFiniteNumber, isRecord, isValidSymbol } from '../../src/logic/utils';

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
