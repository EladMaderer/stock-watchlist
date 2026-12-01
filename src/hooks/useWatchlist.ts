import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

import { DEFAULT_SYMBOLS, STORAGE_KEYS } from '../constants/Constants';
import { Strings } from '../constants/Strings';
import { addSymbol, parseJson, parseWatchlist, removeSymbol } from '../logic/utils';
import { Watchlist } from '../types/types';

const readStoredSymbols = async (): Promise<string[]> => {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEYS.watchlist);

    return parseWatchlist(parseJson(stored)) ?? [...DEFAULT_SYMBOLS];
  } catch {
    return [...DEFAULT_SYMBOLS];
  }
};

const writeStoredSymbols = async (symbols: string[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.watchlist, JSON.stringify(symbols));
  } catch {
    console.warn(Strings.storage.saveFailed);
  }
};

export const useWatchlist = (): Watchlist => {
  const [symbols, setSymbols] = useState<string[] | null>(null);

  useEffect(() => {
    let isMounted = true;

    const load = async (): Promise<void> => {
      const stored = await readStoredSymbols();

      if (isMounted) {
        setSymbols(stored);
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (symbols !== null) {
      writeStoredSymbols(symbols);
    }
  }, [symbols]);

  const add = useCallback((symbol: string) => {
    setSymbols((current) => {
      if (current === null) {
        return current;
      }

      const result = addSymbol(current, symbol);

      return result.ok ? result.symbols : current;
    });
  }, []);

  const remove = useCallback((symbol: string) => {
    setSymbols((current) => (current === null ? current : removeSymbol(current, symbol)));
  }, []);

  return { symbols, add, remove };
};
