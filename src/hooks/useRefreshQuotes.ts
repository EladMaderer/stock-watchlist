import { onlineManager, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { ACTIVE_QUERIES, QUERY_KEYS } from '../constants/Constants';
import { RefreshQuotes } from '../types/types';

export const useRefreshQuotes = (): RefreshQuotes => {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    // Offline, a refetch stays paused until the network returns, which would leave the spinner stuck.
    if (!onlineManager.isOnline()) {
      return;
    }

    setIsRefreshing(true);

    try {
      await queryClient.refetchQueries({ queryKey: [QUERY_KEYS.quote], type: ACTIVE_QUERIES });
    } finally {
      setIsRefreshing(false);
    }
  }, [queryClient]);

  return { isRefreshing, refresh };
};
