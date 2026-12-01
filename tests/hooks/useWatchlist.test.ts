import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { DEFAULT_SYMBOLS } from '../../src/constants/Constants';
import { useWatchlist } from '../../src/hooks/useWatchlist';

const KEY = 'watchlist:v1';

const storedSymbols = async (): Promise<unknown> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');

const renderLoaded = async () => {
  const hook = await renderHook(() => useWatchlist());

  await waitFor(() => expect(hook.result.current.symbols).not.toBeNull());

  return hook;
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('useWatchlist', () => {
  it('renders null first, while the saved list loads', async () => {
    const rendered: (string[] | null)[] = [];

    await renderHook(() => {
      const watchlist = useWatchlist();

      rendered.push(watchlist.symbols);

      return watchlist;
    });

    expect(rendered[0]).toBeNull();
    expect(rendered.at(-1)).toEqual(DEFAULT_SYMBOLS);
  });

  it('uses the defaults on first launch and saves them', async () => {
    const { result } = await renderLoaded();

    expect(result.current.symbols).toEqual(DEFAULT_SYMBOLS);
    await waitFor(async () => expect(await storedSymbols()).toEqual(DEFAULT_SYMBOLS));
  });

  it('loads the saved list', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify(['TSLA', 'META']));

    const { result } = await renderLoaded();

    expect(result.current.symbols).toEqual(['TSLA', 'META']);
  });

  it('keeps an empty saved list empty, instead of bringing the defaults back', async () => {
    await AsyncStorage.setItem(KEY, '[]');

    const { result } = await renderLoaded();

    expect(result.current.symbols).toEqual([]);
  });

  it.each([
    ['corrupt JSON', 'not json'],
    ['a non-array value', '{"symbols":["AAPL"]}'],
  ])('falls back to the defaults on %s', async (_label, stored) => {
    await AsyncStorage.setItem(KEY, stored);

    const { result } = await renderLoaded();

    expect(result.current.symbols).toEqual(DEFAULT_SYMBOLS);
  });

  it('falls back to the defaults when storage cannot be read', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('disk error'));

    const { result } = await renderLoaded();

    expect(result.current.symbols).toEqual(DEFAULT_SYMBOLS);
  });

  it('adds a symbol and saves it', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.add('META'));

    expect(result.current.symbols).toEqual([...DEFAULT_SYMBOLS, 'META']);
    await waitFor(async () => expect(await storedSymbols()).toEqual([...DEFAULT_SYMBOLS, 'META']));
  });

  it('ignores adding a symbol already in the list', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.add('AAPL'));

    expect(result.current.symbols).toEqual(DEFAULT_SYMBOLS);
  });

  it('removes a symbol and saves it', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.remove('AAPL'));

    const expected = DEFAULT_SYMBOLS.filter((symbol) => symbol !== 'AAPL');

    expect(result.current.symbols).toEqual(expected);
    await waitFor(async () => expect(await storedSymbols()).toEqual(expected));
  });

  it('keeps the change in memory and warns when saving fails', async () => {
    const { result } = await renderLoaded();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));

    await act(() => result.current.remove('AAPL'));

    expect(result.current.symbols).not.toContain('AAPL');
    await waitFor(() => expect(warn).toHaveBeenCalledWith('Could not save the watchlist'));
  });

  it('keeps both of two quick removes', async () => {
    const { result } = await renderLoaded();

    await act(() => {
      result.current.remove('AAPL');
      result.current.remove('MSFT');
    });

    expect(result.current.symbols).toEqual(['NVDA', 'AMZN', 'GOOGL', 'TSLA']);
  });
});
