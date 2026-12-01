import { onlineManager, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { fetchQuote } from '../../src/api/fetchQuote';
import { quoteQueryOptions } from '../../src/api/quoteQueryOptions';
import { useRefreshQuotes } from '../../src/hooks/useRefreshQuotes';

jest.mock('../../src/api/fetchQuote');

let client: QueryClient;

const renderRefresh = async () => {
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  jest.spyOn(client, 'refetchQueries').mockResolvedValue(undefined);

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return renderHook(() => useRefreshQuotes(), { wrapper });
};

afterEach(() => {
  client.clear();
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
  jest.mocked(fetchQuote).mockReset();
});

describe('useRefreshQuotes', () => {
  it('refetches every quote when online', async () => {
    const { result } = await renderRefresh();

    await act(() => result.current.refresh());

    expect(client.refetchQueries).toHaveBeenCalledWith({ queryKey: ['quote'], type: 'active' });
    expect(result.current.isRefreshing).toBe(false);
  });

  it('does nothing offline, so the spinner never gets stuck on a paused fetch', async () => {
    onlineManager.setOnline(false);

    const { result } = await renderRefresh();

    await act(() => result.current.refresh());

    expect(client.refetchQueries).not.toHaveBeenCalled();
    expect(result.current.isRefreshing).toBe(false);
  });

  it('refetches only the quotes on screen, not removed symbols still in the cache', async () => {
    jest
      .mocked(fetchQuote)
      .mockImplementation(async (symbol) => ({ symbol, price: 1, changePercent: 0, quoteTime: 0 }));
    client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, refetchInterval: false } } });
    await client.prefetchQuery(quoteQueryOptions('ZZZZ'));

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = await renderHook(
      () => {
        useQuery({ ...quoteQueryOptions('AAPL'), refetchInterval: false });

        return useRefreshQuotes();
      },
      { wrapper },
    );

    await waitFor(() => expect(fetchQuote).toHaveBeenCalledWith('AAPL', expect.anything()));
    jest.mocked(fetchQuote).mockClear();

    await act(() => result.current.refresh());

    expect(fetchQuote).toHaveBeenCalledTimes(1);
    expect(fetchQuote).toHaveBeenCalledWith('AAPL', expect.anything());
  });
});
