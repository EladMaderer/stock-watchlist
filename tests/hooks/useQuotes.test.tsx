import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { fetchQuote } from '../../src/api/fetchQuote';
import { QuoteErrorReason, QuoteStatus } from '../../src/constants/Enums';
import { useQuotes } from '../../src/hooks/useQuotes';
import { createQuoteError } from '../../src/logic/utils';

jest.mock('../../src/api/fetchQuote');

const fetchQuoteMock = jest.mocked(fetchQuote);

const quoteFor = (symbol: string, price: number) => ({ symbol, price, changePercent: 1.5, quoteTime: 1_000 });

let client: QueryClient;

const renderQuotes = async (symbols: string[]) => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  const hook = await renderHook(() => useQuotes(symbols, Date.now()), { wrapper });

  return { ...hook, client };
};

afterEach(() => {
  client.clear();
  jest.resetAllMocks();
});

describe('useQuotes', () => {
  it('fetches one quote per symbol and shows each as success', async () => {
    fetchQuoteMock.mockImplementation(async (symbol) => quoteFor(symbol, 100));

    const { result } = await renderQuotes(['AAPL', 'MSFT']);

    await waitFor(() => expect(result.current.states.MSFT.status).toBe(QuoteStatus.Success));
    expect(result.current.states.AAPL).toEqual({
      status: QuoteStatus.Success,
      quote: quoteFor('AAPL', 100),
      isStale: false,
    });
    expect(fetchQuoteMock).toHaveBeenCalledTimes(2);
  });

  it('shows one row as an error without affecting the others', async () => {
    fetchQuoteMock.mockImplementation(async (symbol) => {
      if (symbol === 'XXXX') {
        throw createQuoteError(QuoteErrorReason.NotFound);
      }

      return quoteFor(symbol, 100);
    });

    const { result } = await renderQuotes(['AAPL', 'XXXX']);

    await waitFor(() => expect(result.current.states.XXXX.status).toBe(QuoteStatus.Error));
    expect(result.current.states.XXXX).toEqual({ status: QuoteStatus.Error, reason: QuoteErrorReason.NotFound });
    expect(result.current.states.AAPL.status).toBe(QuoteStatus.Success);
    expect(result.current.isApiFailing).toBe(false);
  });

  it('keeps the last price, marked stale, when a refresh fails', async () => {
    fetchQuoteMock.mockResolvedValueOnce(quoteFor('AAPL', 100));

    const { result, client } = await renderQuotes(['AAPL']);

    await waitFor(() => expect(result.current.states.AAPL.status).toBe(QuoteStatus.Success));

    fetchQuoteMock.mockRejectedValueOnce(createQuoteError(QuoteErrorReason.Server));
    await act(() => client.refetchQueries());

    await waitFor(() =>
      expect(result.current.states.AAPL).toEqual({
        status: QuoteStatus.Success,
        quote: quoteFor('AAPL', 100),
        isStale: true,
      }),
    );
    expect(result.current.isApiFailing).toBe(true);
  });
});
