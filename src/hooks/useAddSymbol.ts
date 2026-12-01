import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { quoteQueryOptions } from '../api/quoteQueryOptions';
import { QuoteErrorReason } from '../constants/Enums';
import { addSymbol, getQuoteErrorReason } from '../logic/utils';
import { AddFailure, AddSymbolForm, Watchlist } from '../types/types';

export const useAddSymbol = (watchlist: Watchlist): AddSymbolForm => {
  const queryClient = useQueryClient();
  const isSubmitting = useRef(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<AddFailure | null>(null);
  const { symbols, add } = watchlist;

  const submit = useCallback(
    async (input: string): Promise<boolean> => {
      if (symbols === null || isSubmitting.current) {
        return false;
      }

      const result = addSymbol(symbols, input);

      if (!result.ok) {
        setError(result.error);

        return false;
      }

      isSubmitting.current = true;
      setIsChecking(true);

      try {
        // Also caches the quote, so the new row shows its price at once.
        await queryClient.fetchQuery({ ...quoteQueryOptions(result.symbol), retry: false });
        add(result.symbol);
        setError(null);

        return true;
      } catch (fetchError) {
        setError(getQuoteErrorReason(fetchError) ?? QuoteErrorReason.Server);

        return false;
      } finally {
        isSubmitting.current = false;
        setIsChecking(false);
      }
    },
    [symbols, add, queryClient],
  );

  const clearError = useCallback(() => setError(null), []);

  return { submit, isChecking, error, clearError };
};
