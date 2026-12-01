import { useQueries } from '@tanstack/react-query';

import { quoteQueryOptions } from '../api/quoteQueryOptions';
import { CLOCK_TICK_MS } from '../constants/Constants';
import { toQuotesView } from '../logic/utils';
import { QuotesView } from '../types/types';
import { useNow } from './useNow';

export const useQuotes = (symbols: string[]): QuotesView => {
  const results = useQueries({ queries: symbols.map(quoteQueryOptions) });
  const now = useNow(CLOCK_TICK_MS);

  return toQuotesView(symbols, results, now);
};
