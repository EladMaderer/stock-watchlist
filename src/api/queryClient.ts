import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import {
  APP_STATE_ACTIVE,
  APP_STATE_CHANGE_EVENT,
  MAX_RETRIES,
  SNAPSHOT_MAX_AGE_MS,
  SNAPSHOT_SAVE_THROTTLE_MS,
  STORAGE_KEYS,
} from '../constants/Constants';
import { isRetryableError } from '../logic/utils';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Must be at least maxAge, or restored quotes are garbage collected before they are shown.
      gcTime: SNAPSHOT_MAX_AGE_MS,
      retry: (failureCount, error) => failureCount < MAX_RETRIES && isRetryableError(error),
    },
  },
});

export const persistOptions = {
  persister: createAsyncStoragePersister({
    storage: AsyncStorage,
    key: STORAGE_KEYS.snapshot,
    throttleTime: SNAPSHOT_SAVE_THROTTLE_MS,
  }),
  maxAge: SNAPSHOT_MAX_AGE_MS,
  buster: STORAGE_KEYS.snapshot,
};

export const setupQueryManagers = (): void => {
  // isConnected is null while unknown at startup: treat that as online, not offline.
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(state.isConnected !== false)),
  );

  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener(APP_STATE_CHANGE_EVENT, (status) =>
      handleFocus(status === APP_STATE_ACTIVE),
    );

    return () => subscription.remove();
  });
};
