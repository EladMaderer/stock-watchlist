import { renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { usePriceFlash } from '../../src/hooks/usePriceFlash';

const renderFlash = async (initialPrice: number | null) => {
  const hook = await renderHook(({ price }: { price: number | null }) => usePriceFlash(price), {
    initialProps: { price: initialPrice },
  });

  const up: number[] = [];
  const down: number[] = [];

  hook.result.current.upOpacity.addListener(({ value }) => up.push(value));
  hook.result.current.downOpacity.addListener(({ value }) => down.push(value));

  return { ...hook, up, down };
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('usePriceFlash', () => {
  it('flashes green on an uptick, then starts an 800 ms fade', async () => {
    const timing = jest.spyOn(Animated, 'timing');
    const { result, rerender, up, down } = await renderFlash(100);

    await rerender({ price: 101 });

    expect(up[0]).toBe(1);
    expect(down).toEqual([]);
    expect(timing).toHaveBeenCalledWith(
      result.current.upOpacity,
      expect.objectContaining({ toValue: 0, duration: 800 }),
    );
  });

  it('flashes red on a downtick', async () => {
    const { rerender, up, down } = await renderFlash(100);

    await rerender({ price: 99.5 });

    expect(down[0]).toBe(1);
    expect(up).toEqual([]);
  });

  it.each([
    ['the price is unchanged', 100, 100],
    ['the first price arrives after loading', null, 100],
    ['the quote goes away', 100, null],
  ])('does not flash when %s', async (_label, before, after) => {
    const { rerender, up, down } = await renderFlash(before);

    await rerender({ price: after });

    expect(up).toEqual([]);
    expect(down).toEqual([]);
  });
});
