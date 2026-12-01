import { fetchQuote } from '../../src/api/fetchQuote';
import { QuoteErrorReason } from '../../src/constants/Enums';
import { getQuoteErrorReason } from '../../src/logic/utils';

const quote = { symbol: 'AAPL', price: 261.74, changePercent: 0.8826, quoteTime: 1764600000000 };

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const hangUntilAborted = (_url: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
  });

const reasonOf = async (promise: Promise<unknown>): Promise<QuoteErrorReason | null> => {
  try {
    await promise;
  } catch (error) {
    return getQuoteErrorReason(error);
  }

  throw new Error('expected the promise to reject');
};

let fetchMock: jest.SpyInstance;
let caller: AbortController;

beforeEach(() => {
  fetchMock = jest.spyOn(globalThis, 'fetch');
  caller = new AbortController();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('fetchQuote', () => {
  it('returns the validated quote', async () => {
    fetchMock.mockResolvedValue(jsonResponse(quote));

    await expect(fetchQuote('AAPL', caller.signal)).resolves.toEqual(quote);
  });

  it('calls our API with the symbol encoded', async () => {
    fetchMock.mockResolvedValue(jsonResponse(quote));

    await fetchQuote('A B', caller.signal);

    expect(fetchMock.mock.calls[0][0]).toBe('/api/quote?symbol=A%20B');
  });

  it.each([
    [400, QuoteErrorReason.InvalidSymbol],
    [403, QuoteErrorReason.NotAvailable],
    [404, QuoteErrorReason.NotFound],
    [429, QuoteErrorReason.RateLimited],
    [504, QuoteErrorReason.Timeout],
    [500, QuoteErrorReason.Server],
    [502, QuoteErrorReason.Server],
  ])('maps status %p to %p', async (status, reason) => {
    fetchMock.mockResolvedValue(jsonResponse({ error: reason }, status));

    expect(await reasonOf(fetchQuote('AAPL', caller.signal))).toBe(reason);
  });

  it.each([
    ['an unexpected shape', jsonResponse({ price: 'x' })],
    ['a non-JSON body', new Response('<html>', { status: 200 })],
  ])('rejects %s as invalidResponse', async (_label, response) => {
    fetchMock.mockResolvedValue(response);

    expect(await reasonOf(fetchQuote('AAPL', caller.signal))).toBe(QuoteErrorReason.InvalidResponse);
  });

  it('maps a network failure to network', async () => {
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));

    expect(await reasonOf(fetchQuote('AAPL', caller.signal))).toBe(QuoteErrorReason.Network);
  });

  it('maps the timeout firing to timeout', async () => {
    const timeout = new AbortController();

    jest.spyOn(AbortSignal, 'timeout').mockReturnValue(timeout.signal);
    fetchMock.mockImplementation(hangUntilAborted);

    const pending = reasonOf(fetchQuote('AAPL', caller.signal));

    timeout.abort();

    expect(await pending).toBe(QuoteErrorReason.Timeout);
  });

  it('passes a cancel from the caller through, without a reason', async () => {
    fetchMock.mockImplementation(hangUntilAborted);

    const pending = reasonOf(fetchQuote('AAPL', caller.signal));

    caller.abort();

    expect(await pending).toBeNull();
  });
});
