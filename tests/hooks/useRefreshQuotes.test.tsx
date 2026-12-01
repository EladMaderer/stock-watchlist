import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { useRefreshQuotes } from '../../src/hooks/useRefreshQuotes';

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
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

describe('useRefreshQuotes', () => {
  it('refetches every quote when online', async () => {
    const { result } = await renderRefresh();

    await act(() => result.current.refresh());

    expect(client.refetchQueries).toHaveBeenCalledWith({ queryKey: ['quote'] });
    expect(result.current.isRefreshing).toBe(false);
  });

  it('does nothing offline, so the spinner never gets stuck on a paused fetch', async () => {
    onlineManager.setOnline(false);

    const { result } = await renderRefresh();

    await act(() => result.current.refresh());

    expect(client.refetchQueries).not.toHaveBeenCalled();
    expect(result.current.isRefreshing).toBe(false);
  });
});
