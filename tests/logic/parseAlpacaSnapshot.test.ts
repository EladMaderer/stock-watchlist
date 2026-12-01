import { parseAlpacaSnapshot } from '../../src/logic/parseAlpacaSnapshot';

const snapshot = {
  symbol: 'AAPL',
  latestTrade: { p: 350.71, t: '2026-12-01T16:16:36.357631507Z', x: 'V' },
  prevDailyBar: { c: 352.57 },
  dailyBar: { c: 350.88 },
};

describe('parseAlpacaSnapshot', () => {
  it('uses the latest trade, its time, and the change from the previous close', () => {
    const quote = parseAlpacaSnapshot('AAPL', snapshot);

    expect(quote).toEqual({
      symbol: 'AAPL',
      price: 350.71,
      changePercent: expect.any(Number),
      quoteTime: Date.UTC(2026, 11, 1, 16, 16, 36, 357),
    });
    expect(quote?.changePercent).toBeCloseTo(-0.5276, 4);
  });

  it.each([
    ['null', null],
    ['an array', [snapshot]],
    ['no latest trade', { ...snapshot, latestTrade: null }],
    ['no previous close bar', { ...snapshot, prevDailyBar: undefined }],
    ['a zero price', { ...snapshot, latestTrade: { ...snapshot.latestTrade, p: 0 } }],
    ['a string price', { ...snapshot, latestTrade: { ...snapshot.latestTrade, p: '350.71' } }],
    ['a zero previous close, which would divide by zero', { ...snapshot, prevDailyBar: { c: 0 } }],
    ['a numeric time instead of ISO', { ...snapshot, latestTrade: { ...snapshot.latestTrade, t: 1796141796 } }],
    ['an unparseable time', { ...snapshot, latestTrade: { ...snapshot.latestTrade, t: 'yesterday' } }],
  ])('rejects %s', (_label, raw) => {
    expect(parseAlpacaSnapshot('AAPL', raw)).toBeNull();
  });
});
