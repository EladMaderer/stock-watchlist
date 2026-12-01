/**
 * @jest-environment node
 */
import handler from '../../api/quote';

const alpacaSnapshot = {
  symbol: 'AAPL',
  latestTrade: { p: 350.71, t: '2026-12-01T16:16:36.357631507Z', x: 'V' },
  prevDailyBar: { c: 352.57 },
};

// Consolidated daily bars: Monday's official close is 354, and today's partial bar must be ignored.
const sipBars = {
  bars: [
    { t: '2026-11-27T05:00:00Z', c: 278.85 },
    { t: '2026-11-30T05:00:00Z', c: 354 },
    { t: '2026-12-01T05:00:00Z', c: 999 },
  ],
};

let symbolCounter = 0;

// The function keeps closes in memory per symbol, so each test uses its own symbol.
const freshSymbol = (): string => {
  symbolCounter += 1;

  return `Q${String.fromCharCode(65 + symbolCounter)}`;
};

const mockAlpaca = (snapshotResponse: () => Response, barsResponse: () => Response = () => Response.json(sipBars)) =>
  fetchMock.mockImplementation(async (url: URL) =>
    String(url).includes('/snapshot') ? snapshotResponse() : barsResponse(),
  );

const barsCalls = (): number => fetchMock.mock.calls.filter(([url]) => String(url).includes('/bars')).length;

const callQuote = (query: string, method = 'GET'): Promise<Response> =>
  handler.fetch(new Request(`https://test.local/api/quote${query}`, { method }));

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  process.env.ALPACA_API_KEY_ID = 'test-key-id';
  process.env.ALPACA_API_SECRET_KEY = 'test-secret';
  fetchMock = jest.spyOn(globalThis, 'fetch');
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.ALPACA_API_KEY_ID;
  delete process.env.ALPACA_API_SECRET_KEY;
});

describe('api/quote', () => {
  it('returns the quote, with the change against the consolidated close, and a CDN cache header', async () => {
    const symbol = freshSymbol();

    mockAlpaca(() => Response.json(alpacaSnapshot));

    const response = await callQuote(`?symbol=${symbol}`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=5');
    expect(body).toEqual({
      symbol,
      price: 350.71,
      changePercent: expect.any(Number),
      quoteTime: Date.UTC(2026, 11, 1, 16, 16, 36, 357),
    });
    expect(body.changePercent).toBeCloseTo(((350.71 - 354) / 354) * 100, 6);
  });

  it('asks for the IEX trade and delayed consolidated daily bars, with the keys in headers only', async () => {
    mockAlpaca(() => Response.json(alpacaSnapshot));

    await callQuote('?symbol=BRK.B');

    const [snapshotUrl, init] = fetchMock.mock.calls[0];
    const barsUrl = new URL(String(fetchMock.mock.calls[1][0]));
    const end = Date.parse(barsUrl.searchParams.get('end') ?? '');

    expect(String(snapshotUrl)).toBe('https://data.alpaca.markets/v2/stocks/BRK.B/snapshot?feed=iex');
    expect(barsUrl.pathname).toBe('/v2/stocks/BRK.B/bars');
    expect(barsUrl.searchParams.get('feed')).toBe('sip');
    expect(barsUrl.searchParams.get('timeframe')).toBe('1Day');
    expect(Date.now() - end).toBeGreaterThanOrEqual(15 * 60 * 1000);
    expect(init.headers).toEqual({ 'APCA-API-KEY-ID': 'test-key-id', 'APCA-API-SECRET-KEY': 'test-secret' });
  });

  it('fetches the consolidated close once per symbol and trading day', async () => {
    const symbol = freshSymbol();

    mockAlpaca(() => Response.json(alpacaSnapshot));

    await callQuote(`?symbol=${symbol}`);
    await callQuote(`?symbol=${symbol}`);

    expect(barsCalls()).toBe(1);
  });

  it.each([
    ['fails', () => new Response(null, { status: 403 })],
    ['has no earlier bar', () => Response.json({ bars: [] })],
  ])('falls back to the IEX close when the consolidated close %s', async (_label, barsResponse) => {
    mockAlpaca(() => Response.json(alpacaSnapshot), barsResponse);

    const response = await callQuote(`?symbol=${freshSymbol()}`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.changePercent).toBeCloseTo(((350.71 - 352.57) / 352.57) * 100, 6);
    expect(console.warn).toHaveBeenCalled();
  });

  it.each(['', '?symbol=', '?symbol=aapl', '?symbol=TOOLONG', '?symbol=AAPL%3BDROP', '?other=AAPL'])(
    'rejects %p with 400 and never calls Alpaca',
    async (query) => {
      const response = await callQuote(query);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: 'invalidSymbol' });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('allows GET only', async () => {
    const response = await callQuote('?symbol=AAPL', 'POST');

    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('GET');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(['ALPACA_API_KEY_ID', 'ALPACA_API_SECRET_KEY'])(
    'fails with 500 and logs when %s is missing',
    async (name) => {
      delete process.env[name];

      const response = await callQuote('?symbol=AAPL');

      expect(response.status).toBe(500);
      expect(console.error).toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    [404, 404, 'notFound'],
    [429, 429, 'rateLimited'],
    [401, 502, 'server'],
    [403, 502, 'server'],
    [500, 502, 'server'],
  ])('maps Alpaca status %p to %p %p', async (upstreamStatus, status, reason) => {
    fetchMock.mockResolvedValue(Response.json({ message: 'upstream' }, { status: upstreamStatus }));

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: reason });
  });

  it.each([
    ['a non-JSON body', new Response('<html>')],
    ['a snapshot without a latest trade', Response.json({ ...alpacaSnapshot, latestTrade: null })],
  ])('maps %s to 502 invalidResponse', async (_label, upstream) => {
    fetchMock.mockResolvedValue(upstream);

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: 'invalidResponse' });
  });

  it.each([
    ['a timeout', new DOMException('timed out', 'TimeoutError'), 504, 'timeout'],
    ['a network failure', new TypeError('fetch failed'), 502, 'network'],
  ])('maps %s to %p %p', async (_label, error, status, reason) => {
    fetchMock.mockRejectedValue(error);

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: reason });
  });

  it.each([
    ['a quote', Response.json(alpacaSnapshot), `?symbol=${freshSymbol()}`],
    ['a not found error', Response.json({ message: 'no snapshot found for XXXX' }, { status: 404 }), '?symbol=XXXX'],
    ['a validation error', Response.json(alpacaSnapshot), '?symbol=bad'],
  ])('allows any origin on %s, so the browser can read it', async (_label, upstream, query) => {
    fetchMock.mockResolvedValue(upstream);

    const response = await callQuote(query);

    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('does not let the CDN cache errors', async () => {
    fetchMock.mockResolvedValue(Response.json({ message: 'no snapshot found for XXXX' }, { status: 404 }));

    const response = await callQuote('?symbol=XXXX');

    expect(response.headers.get('Cache-Control')).toBeNull();
  });
});
