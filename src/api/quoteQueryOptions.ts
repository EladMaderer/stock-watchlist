import { queryOptions } from '@tanstack/react-query';

import { POLL_INTERVAL_MS, QUERY_KEYS } from '../constants/Constants';
import { fetchQuote } from './fetchQuote';

export const quoteQueryOptions = (symbol: string) =>
  queryOptions({
    queryKey: [QUERY_KEYS.quote, symbol],
    queryFn: ({ signal }) => fetchQuote(symbol, signal),
    refetchInterval: POLL_INTERVAL_MS,
  });
