/**
 * @jest-environment node
 */
import handler from '../../api/quote';

const alpacaSnapshot = {
  symbol: 'AAPL',
  latestTrade: { p: 350.71, t: '2026-12-01T16:16:36.357631507Z', x: 'V' },
  prevDailyBar: { c: 352.57 },
};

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
  it('returns the quote with a CDN cache header', async () => {
    fetchMock.mockResolvedValue(Response.json(alpacaSnapshot));

    const response = await callQuote('?symbol=AAPL');
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=5');
    expect(body).toEqual({
      symbol: 'AAPL',
      price: 350.71,
      changePercent: expect.any(Number),
      quoteTime: Date.UTC(2026, 11, 1, 16, 16, 36, 357),
    });
  });

  it('asks for the IEX feed and sends the keys in headers, never in the URL', async () => {
    fetchMock.mockResolvedValue(Response.json(alpacaSnapshot));

    await callQuote('?symbol=BRK.B');

    const [url, init] = fetchMock.mock.calls[0];

    expect(String(url)).toBe('https://data.alpaca.markets/v2/stocks/BRK.B/snapshot?feed=iex');
    expect(init.headers).toEqual({ 'APCA-API-KEY-ID': 'test-key-id', 'APCA-API-SECRET-KEY': 'test-secret' });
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

  it.each(['ALPACA_API_KEY_ID', 'ALPACA_API_SECRET_KEY'])('fails with 500 and logs when %s is missing', async (name) => {
    delete process.env[name];

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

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
    ['a quote', Response.json(alpacaSnapshot), '?symbol=AAPL'],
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
