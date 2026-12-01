/**
 * @jest-environment node
 */
import handler from '../../api/quote';

const finnhubOk = { c: 261.74, d: 2.29, dp: 0.8826, h: 263.31, l: 260.68, o: 261.07, pc: 259.45, t: 1764600000 };
const finnhubUnknown = { c: 0, d: null, dp: null, h: 0, l: 0, o: 0, pc: 0, t: 0 };

const callQuote = (query: string, method = 'GET'): Promise<Response> =>
  handler.fetch(new Request(`https://test.local/api/quote${query}`, { method }));

let fetchMock: jest.SpyInstance;

beforeEach(() => {
  process.env.FINNHUB_API_KEY = 'test-key';
  fetchMock = jest.spyOn(globalThis, 'fetch');
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.FINNHUB_API_KEY;
});

describe('api/quote', () => {
  it('returns the quote with a CDN cache header', async () => {
    fetchMock.mockResolvedValue(Response.json(finnhubOk));

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('public, max-age=0, s-maxage=10');
    expect(await response.json()).toEqual({
      symbol: 'AAPL',
      price: 261.74,
      changePercent: 0.8826,
      quoteTime: 1764600000000,
    });
  });

  it('sends the key in a header, never in the URL', async () => {
    fetchMock.mockResolvedValue(Response.json(finnhubOk));

    await callQuote('?symbol=AAPL');

    const [url, init] = fetchMock.mock.calls[0];

    expect(String(url)).toBe('https://finnhub.io/api/v1/quote?symbol=AAPL');
    expect(init.headers).toEqual({ 'X-Finnhub-Token': 'test-key' });
  });

  it.each(['', '?symbol=', '?symbol=aapl', '?symbol=TOOLONG', '?symbol=AAPL%3BDROP', '?other=AAPL'])(
    'rejects %p with 400 and never calls Finnhub',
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

  it('fails with 500 and logs when the key is missing', async () => {
    delete process.env.FINNHUB_API_KEY;

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(500);
    expect(console.error).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('maps a price of 0 to 404 not found', async () => {
    fetchMock.mockResolvedValue(Response.json(finnhubUnknown));

    const response = await callQuote('?symbol=XXXX');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'notFound' });
  });

  it.each([
    [403, 403, 'notAvailable'],
    [429, 429, 'rateLimited'],
    [401, 502, 'server'],
    [500, 502, 'server'],
  ])('maps Finnhub status %p to %p %p', async (upstreamStatus, status, reason) => {
    fetchMock.mockResolvedValue(new Response(null, { status: upstreamStatus }));

    const response = await callQuote('?symbol=AAPL');

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: reason });
  });

  it.each([
    ['a non-JSON body', new Response('<html>')],
    ['an unexpected shape', Response.json({ c: '261.74' })],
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
    ['a quote', Response.json(finnhubOk), '?symbol=AAPL'],
    ['a not found error', Response.json(finnhubUnknown), '?symbol=XXXX'],
    ['a validation error', Response.json(finnhubOk), '?symbol=bad'],
  ])('allows any origin on %s, so the browser can read it', async (_label, upstream, query) => {
    fetchMock.mockResolvedValue(upstream);

    const response = await callQuote(query);

    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('does not let the CDN cache errors', async () => {
    fetchMock.mockResolvedValue(Response.json(finnhubUnknown));

    const response = await callQuote('?symbol=XXXX');

    expect(response.headers.get('Cache-Control')).toBeNull();
  });
});
