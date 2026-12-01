import { useEffect, useRef, useState } from 'react';
import { Animated, Platform } from 'react-native';

import { PRICE_FLASH_MS } from '../constants/Constants';
import { PriceFlash } from '../types/types';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

// Flashes green on an uptick and red on a downtick, compared with the previous price, not the daily change.
export const usePriceFlash = (price: number | null): PriceFlash => {
  const [upOpacity] = useState(() => new Animated.Value(0));
  const [downOpacity] = useState(() => new Animated.Value(0));
  const previousPrice = useRef(price);

  useEffect(() => {
    const before = previousPrice.current;

    previousPrice.current = price;

    if (before === null || price === null || price === before) {
      return;
    }

    const flashing = price > before ? upOpacity : downOpacity;

    flashing.setValue(1);

    const animation = Animated.timing(flashing, {
      toValue: 0,
      duration: PRICE_FLASH_MS,
      useNativeDriver: USE_NATIVE_DRIVER,
    });

    animation.start();

    return () => animation.stop();
  }, [price, upOpacity, downOpacity]);

  return { upOpacity, downOpacity };
};
