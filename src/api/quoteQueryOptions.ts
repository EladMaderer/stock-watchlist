import { queryOptions } from '@tanstack/react-query';

import { QUERY_KEYS } from '../constants/Constants';
import { getPollInterval } from '../logic/market';
import { fetchQuote } from './fetchQuote';

export const quoteQueryOptions = (symbol: string) =>
  queryOptions({
    queryKey: [QUERY_KEYS.quote, symbol],
    queryFn: ({ signal }) => fetchQuote(symbol, signal),
    refetchInterval: () => getPollInterval(Date.now()),
  });
