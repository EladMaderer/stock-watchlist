import { renderHook } from '@testing-library/react-native';
import { Alert, AlertButton, BackHandler } from 'react-native';

import { useConfirmExit } from '../../src/hooks/useConfirmExit';

type BackPressHandler = Parameters<typeof BackHandler.addEventListener>[1];

let onBackPress: BackPressHandler;
const backPress: Parameters<BackPressHandler>[0] = { type: 'hardwareBackPress', timeStamp: 0 };
const remove = jest.fn();

beforeEach(() => {
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    onBackPress = handler;

    return { remove };
  });
  jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  remove.mockClear();
});

const buttonsShown = (): AlertButton[] => jest.mocked(Alert.alert).mock.calls[0][2] ?? [];

describe('useConfirmExit', () => {
  it('handles Back itself and asks before exiting', async () => {
    await renderHook(() => useConfirmExit());

    expect(onBackPress(backPress)).toBe(true);
    expect(Alert.alert).toHaveBeenCalledWith(
      'Exit Stock Watchlist?',
      'Your watchlist is saved.',
      expect.any(Array),
      { cancelable: true },
    );
    expect(BackHandler.exitApp).not.toHaveBeenCalled();
  });

  it('exits only when Exit is chosen', async () => {
    await renderHook(() => useConfirmExit());
    onBackPress(backPress);

    const [cancel, exit] = buttonsShown();

    cancel.onPress?.();
    expect(BackHandler.exitApp).not.toHaveBeenCalled();

    exit.onPress?.();
    expect(BackHandler.exitApp).toHaveBeenCalledTimes(1);
  });

  it('stops listening on unmount', async () => {
    const { unmount } = await renderHook(() => useConfirmExit());

    await unmount();

    expect(remove).toHaveBeenCalledTimes(1);
  });
});
