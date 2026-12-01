import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { persistOptions, queryClient, setupQueryManagers } from './src/api/queryClient';
import { Theme } from './src/constants/Theme';
import { WatchlistScreen } from './src/screens/WatchlistScreen';

setupQueryManagers();

export const App = () => (
  <SafeAreaProvider style={styles.root}>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <StatusBar style="light" />
      <WatchlistScreen />
    </PersistQueryClientProvider>
  </SafeAreaProvider>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
});
