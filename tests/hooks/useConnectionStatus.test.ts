import { onlineManager } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';

import { ConnectionStatus } from '../../src/constants/Enums';
import { useConnectionStatus } from '../../src/hooks/useConnectionStatus';

afterEach(() => {
  onlineManager.setOnline(true);
});

describe('useConnectionStatus', () => {
  it('is online by default', async () => {
    const { result } = await renderHook(() => useConnectionStatus(false));

    expect(result.current).toBe(ConnectionStatus.Online);
  });

  it('reports API failing while online', async () => {
    const { result } = await renderHook(() => useConnectionStatus(true));

    expect(result.current).toBe(ConnectionStatus.ApiFailing);
  });

  it('follows the online manager, the same signal that pauses the queries', async () => {
    const { result } = await renderHook(() => useConnectionStatus(true));

    await act(() => onlineManager.setOnline(false));

    expect(result.current).toBe(ConnectionStatus.Offline);

    await act(() => onlineManager.setOnline(true));

    expect(result.current).toBe(ConnectionStatus.ApiFailing);
  });
});
