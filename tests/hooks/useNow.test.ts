import { act, renderHook } from '@testing-library/react-native';

import { useNow } from '../../src/hooks/useNow';

beforeEach(() => {
  jest.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useNow', () => {
  it('starts at the current time and advances on each tick', async () => {
    const { result } = await renderHook(() => useNow(5_000));

    expect(result.current).toBe(1_000_000);

    await act(() => jest.advanceTimersByTime(5_000));

    expect(result.current).toBe(1_005_000);
  });

  it('stops its timer on unmount', async () => {
    const { unmount } = await renderHook(() => useNow(5_000));
    const clearIntervalSpy = jest.spyOn(globalThis, 'clearInterval');

    await unmount();

    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
  });
});
