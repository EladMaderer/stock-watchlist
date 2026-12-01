import { StatusBar } from 'expo-status-bar';
import { FlatList, StyleSheet, Text, View } from 'react-native';

// Slice 0 spike only: proves the stack renders on Android, web and Vercel.
// Replaced by WatchlistScreen in slice 6.
interface SpikeRow {
  symbol: string;
  price: string;
  change: string;
}

const SPIKE_ROWS: SpikeRow[] = [{ symbol: 'AAPL', price: '123.45', change: '▲ +1.23%' }];

export const App = () => (
  <View style={styles.container}>
    <Text style={styles.title}>Watchlist</Text>
    <FlatList
      data={SPIKE_ROWS}
      keyExtractor={(row) => row.symbol}
      renderItem={({ item }) => (
        <View style={styles.row}>
          <Text style={styles.symbol}>{item.symbol}</Text>
          <Text style={styles.price}>{item.price}</Text>
          <Text style={styles.change}>{item.change}</Text>
        </View>
      )}
    />
    <StatusBar style="auto" />
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 48,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  symbol: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  price: {
    width: 96,
    textAlign: 'right',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  change: {
    width: 96,
    textAlign: 'right',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    color: '#1a7f37',
  },
});
