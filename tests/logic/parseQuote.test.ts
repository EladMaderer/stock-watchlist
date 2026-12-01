import { parseQuote } from '../../src/logic/parseQuote';

const validQuote = { symbol: 'AAPL', price: 261.74, changePercent: 0.8826, quoteTime: 1764600000000 };

describe('parseQuote', () => {
  it('accepts a valid quote', () => {
    expect(parseQuote(validQuote)).toEqual(validQuote);
  });

  it('drops unknown fields', () => {
    expect(parseQuote({ ...validQuote, extra: true })).toEqual(validQuote);
  });

  it.each([
    ['null', null],
    ['an array', [validQuote]],
    ['a missing symbol', { ...validQuote, symbol: undefined }],
    ['a zero price', { ...validQuote, price: 0 }],
    ['a string price', { ...validQuote, price: '261.74' }],
    ['a missing percent change', { ...validQuote, changePercent: undefined }],
    ['a string time', { ...validQuote, quoteTime: '2026-12-01' }],
  ])('rejects %s', (_label, raw) => {
    expect(parseQuote(raw)).toBeNull();
  });
});
