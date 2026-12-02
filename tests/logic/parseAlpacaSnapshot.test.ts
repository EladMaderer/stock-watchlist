import {
  parseAlpacaSnapshot,
  parseDailyBars,
  pickPreviousClose,
  toClosedQuote,
  toQuote,
} from '../../src/logic/parseAlpacaSnapshot';

const snapshot = {
  symbol: 'AAPL',
  latestTrade: { p: 350.71, t: '2026-12-01T16:16:36.357631507Z', x: 'V' },
  prevDailyBar: { c: 352.57 },
};

// Alpaca stamps a daily bar at midnight New York time.
const bar = (date: string, close: number) => ({ t: `${date}T05:00:00Z`, c: close });
const day = (date: string) => Date.parse(`${date}T00:00:00Z`);

describe('parseAlpacaSnapshot', () => {
  it('reads the latest trade and the IEX previous close', () => {
    expect(parseAlpacaSnapshot(snapshot)).toEqual({
      price: 350.71,
      tradeTime: Date.UTC(2026, 11, 1, 16, 16, 36, 357),
      iexPreviousClose: 352.57,
    });
  });

  it('still parses without a previous daily bar', () => {
    expect(parseAlpacaSnapshot({ ...snapshot, prevDailyBar: undefined })?.iexPreviousClose).toBeNull();
  });

  it.each([
    ['null', null],
    ['an array', [snapshot]],
    ['no latest trade', { ...snapshot, latestTrade: null }],
    ['a zero price', { ...snapshot, latestTrade: { ...snapshot.latestTrade, p: 0 } }],
    ['a string price', { ...snapshot, latestTrade: { ...snapshot.latestTrade, p: '350.71' } }],
    ['a numeric time instead of ISO', { ...snapshot, latestTrade: { ...snapshot.latestTrade, t: 1796141796 } }],
    ['an unparseable time', { ...snapshot, latestTrade: { ...snapshot.latestTrade, t: 'yesterday' } }],
  ])('rejects %s', (_label, raw) => {
    expect(parseAlpacaSnapshot(raw)).toBeNull();
  });
});

describe('parseDailyBars', () => {
  it('turns bars into New York days and closes', () => {
    expect(parseDailyBars({ bars: [bar('2026-11-27', 278.85), bar('2026-11-30', 354)] })).toEqual([
      { day: day('2026-11-27'), close: 278.85 },
      { day: day('2026-11-30'), close: 354 },
    ]);
  });

  it('skips malformed bars', () => {
    expect(
      parseDailyBars({ bars: [bar('2026-11-30', 354), { t: 'x', c: 1 }, { t: bar('2026-11-30', 0).t, c: 0 }] }),
    ).toEqual([{ day: day('2026-11-30'), close: 354 }]);
  });

  it.each([
    ['no bars (null)', { bars: null }, []],
    ['an empty list', { bars: [] }, []],
    ['a wrong shape', { results: [] }, null],
    ['null', null, null],
  ])('handles %s', (_label, raw, expected) => {
    expect(parseDailyBars(raw)).toEqual(expected);
  });
});

describe('pickPreviousClose', () => {
  const bars = [
    { day: day('2026-11-25'), close: 100 },
    { day: day('2026-11-27'), close: 101 },
    { day: day('2026-11-30'), close: 102 },
    { day: day('2026-12-01'), close: 999 },
  ];

  it.each([
    ["a Tuesday trade uses Monday, ignoring today's partial bar", day('2026-12-01'), 102],
    ['a Monday trade uses Friday', day('2026-11-30'), 101],
    ['a Friday trade skips the Thanksgiving holiday', day('2026-11-27'), 100],
    ['no earlier bar', day('2026-11-25'), null],
  ])('%s', (_label, tradeDay, expected) => {
    expect(pickPreviousClose(bars, tradeDay)).toBe(expected);
  });
});

describe('toQuote', () => {
  const parsed = { price: 350, tradeTime: 1_000, iexPreviousClose: 352.57 };

  it('measures the change against the given previous close', () => {
    const quote = toQuote('AAPL', parsed, 354);

    expect(quote).toEqual({ symbol: 'AAPL', price: 350, changePercent: expect.any(Number), quoteTime: 1_000 });
    expect(quote?.changePercent).toBeCloseTo(-1.1299, 4);
  });

  it('has no quote without a previous close', () => {
    expect(toQuote('AAPL', parsed, null)).toBeNull();
  });
});

describe('toClosedQuote', () => {
  const bars = [
    { day: day('2026-11-30'), close: 354 },
    { day: day('2026-12-01'), close: 351.19 },
  ];

  it("uses the session's official close against the one before, timed at the bell", () => {
    const quote = toClosedQuote('AAPL', bars, day('2026-12-01'));

    expect(quote).toEqual({
      symbol: 'AAPL',
      price: 351.19,
      changePercent: expect.any(Number),
      quoteTime: Date.UTC(2026, 11, 1, 21),
    });
    expect(quote?.changePercent).toBeCloseTo(-0.7938, 4);
  });

  it.each([
    ['the session has no bar yet', day('2026-12-02')],
    ['there is no earlier bar', day('2026-11-30')],
  ])('has no quote when %s', (_label, sessionDay) => {
    expect(toClosedQuote('AAPL', bars, sessionDay)).toBeNull();
  });
});
