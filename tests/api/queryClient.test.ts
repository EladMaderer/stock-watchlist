import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, AppStateStatus } from 'react-native';

import { setupQueryManagers } from '../../src/api/queryClient';

let onAppStateChange: (status: AppStateStatus) => void;
let onNetworkChange: (state: Pick<NetInfoState, 'isConnected'>) => void;

beforeEach(() => {
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, handler) => {
    onAppStateChange = handler;

    return { remove: jest.fn() };
  });
  jest.mocked(NetInfo.addEventListener).mockImplementation((handler) => {
    onNetworkChange = handler as typeof onNetworkChange;

    return jest.fn();
  });

  setupQueryManagers();
});

afterEach(() => {
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
  jest.restoreAllMocks();
});

describe('setupQueryManagers', () => {
  it('pauses polling in the background: React Query sees the app as unfocused', () => {
    onAppStateChange('background');
    expect(focusManager.isFocused()).toBe(false);

    onAppStateChange('active');
    expect(focusManager.isFocused()).toBe(true);
  });

  it.each([
    [false, false],
    [true, true],
    [null, true],
  ])('treats isConnected %p as online %p (unknown at startup is online)', (isConnected, expected) => {
    onNetworkChange({ isConnected });

    expect(onlineManager.isOnline()).toBe(expected);
  });
});
