import { useQueries } from '@tanstack/react-query';

import { quoteQueryOptions } from '../api/quoteQueryOptions';
import { toQuotesView } from '../logic/utils';
import { QuotesView } from '../types/types';

export const useQuotes = (symbols: string[], now: number): QuotesView => {
  const results = useQueries({ queries: symbols.map(quoteQueryOptions) });

  return toQuotesView(symbols, results, now);
};
