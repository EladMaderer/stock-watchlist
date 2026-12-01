import { FinnhubQuoteKind } from '../../src/constants/Enums';
import { parseFinnhubQuote } from '../../src/logic/parseFinnhubQuote';

const validRaw = { c: 261.74, d: 2.29, dp: 0.8826, h: 263.31, l: 260.68, o: 261.07, pc: 259.45, t: 1764600000 };
const unknownSymbolRaw = { c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0, t: 0 };

describe('parseFinnhubQuote', () => {
  it('maps a valid response to a Quote, with the time in milliseconds', () => {
    expect(parseFinnhubQuote('AAPL', validRaw)).toEqual({
      kind: FinnhubQuoteKind.Quote,
      quote: { symbol: 'AAPL', price: 261.74, changePercent: 0.8826, quoteTime: 1764600000000 },
    });
  });

  it('treats a price of 0 as not found', () => {
    expect(parseFinnhubQuote('XXXX', unknownSymbolRaw)).toEqual({ kind: FinnhubQuoteKind.NotFound });
  });

  it.each([
    ['null', null],
    ['a string', 'error'],
    ['an array', [1, 2]],
    ['an empty object', {}],
    ['a negative price', { ...validRaw, c: -1 }],
    ['a string price', { ...validRaw, c: '261.74' }],
    ['a null percent change', { ...validRaw, dp: null }],
    ['a missing time', { ...validRaw, t: undefined }],
  ])('rejects %s as invalid', (_label, raw) => {
    expect(parseFinnhubQuote('AAPL', raw)).toEqual({ kind: FinnhubQuoteKind.Invalid });
  });
});
