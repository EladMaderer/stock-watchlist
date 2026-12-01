import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { ReactNode } from 'react';

import { fetchQuote } from '../../src/api/fetchQuote';
import { AddSymbolError, QuoteErrorReason } from '../../src/constants/Enums';
import { useAddSymbol } from '../../src/hooks/useAddSymbol';
import { createQuoteError } from '../../src/logic/utils';
import { Watchlist } from '../../src/types/types';

jest.mock('../../src/api/fetchQuote');

const fetchQuoteMock = jest.mocked(fetchQuote);

const meta = { symbol: 'META', price: 600, changePercent: 1.2, quoteTime: 1_000 };

let client: QueryClient;
let watchlist: Watchlist;

const renderAdd = async () => {
  client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });

  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );

  return renderHook(() => useAddSymbol(watchlist), { wrapper });
};

beforeEach(() => {
  watchlist = { symbols: ['AAPL', 'MSFT'], add: jest.fn(), remove: jest.fn() };
});

afterEach(() => {
  client.clear();
  jest.resetAllMocks();
});

describe('useAddSymbol', () => {
  it('checks the symbol with the API, caches its quote and adds it', async () => {
    fetchQuoteMock.mockResolvedValue(meta);

    const { result } = await renderAdd();
    let added = false;

    await act(async () => {
      added = await result.current.submit(' meta ');
    });

    expect(added).toBe(true);
    expect(watchlist.add).toHaveBeenCalledWith('META');
    expect(client.getQueryData(['quote', 'META'])).toEqual(meta);
    expect(result.current.error).toBeNull();
  });

  it.each([
    ['invalid input', '12', AddSymbolError.Invalid],
    ['a symbol already in the list', 'aapl', AddSymbolError.Duplicate],
  ])('rejects %s locally, without calling the API', async (_label, input, error) => {
    const { result } = await renderAdd();

    await act(async () => {
      await result.current.submit(input);
    });

    expect(result.current.error).toBe(error);
    expect(fetchQuoteMock).not.toHaveBeenCalled();
    expect(watchlist.add).not.toHaveBeenCalled();
  });

  it.each([[QuoteErrorReason.NotFound], [QuoteErrorReason.RateLimited], [QuoteErrorReason.Network]])(
    'does not add when the API answers %p, and fails fast',
    async (reason) => {
      fetchQuoteMock.mockRejectedValue(createQuoteError(reason));

      const { result } = await renderAdd();

      await act(async () => {
        await result.current.submit('ZZZZ');
      });

      expect(result.current.error).toBe(reason);
      expect(watchlist.add).not.toHaveBeenCalled();
      expect(fetchQuoteMock).toHaveBeenCalledTimes(1);
    },
  );

  it('ignores a second submit while the first is checking', async () => {
    fetchQuoteMock.mockResolvedValue(meta);

    const { result } = await renderAdd();

    await act(async () => {
      await Promise.all([result.current.submit('META'), result.current.submit('META')]);
    });

    expect(fetchQuoteMock).toHaveBeenCalledTimes(1);
    expect(watchlist.add).toHaveBeenCalledTimes(1);
  });

  it('clears the error', async () => {
    const { result } = await renderAdd();

    await act(async () => {
      await result.current.submit('12');
    });
    await act(() => result.current.clearError());

    expect(result.current.error).toBeNull();
  });
});
