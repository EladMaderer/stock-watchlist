import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { ConnectionStatus } from '../constants/Enums';
import { getConnectionStatus } from '../logic/utils';

const subscribeToOnline = (onChange: () => void): (() => void) => onlineManager.subscribe(onChange);

const getIsOnline = (): boolean => onlineManager.isOnline();

export const useConnectionStatus = (isApiFailing: boolean): ConnectionStatus => {
  const isOnline = useSyncExternalStore(subscribeToOnline, getIsOnline);

  return getConnectionStatus(isOnline, isApiFailing);
};
