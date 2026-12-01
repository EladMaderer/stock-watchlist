import { useEffect } from 'react';
import { Alert, BackHandler } from 'react-native';

import { BACK_PRESS_EVENT } from '../constants/Constants';
import { Strings } from '../constants/Strings';

// Android back on the only screen asks before closing; it never changes data. No-op on web.
export const useConfirmExit = (): void => {
  useEffect(() => {
    const subscription = BackHandler.addEventListener(BACK_PRESS_EVENT, () => {
      Alert.alert(
        Strings.exitDialog.title,
        Strings.exitDialog.message,
        [
          { text: Strings.exitDialog.cancel, style: 'cancel' },
          { text: Strings.exitDialog.exit, style: 'destructive', onPress: () => BackHandler.exitApp() },
        ],
        { cancelable: true },
      );

      return true;
    });

    return () => subscription.remove();
  }, []);
};
