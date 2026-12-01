import { ActivityIndicator, FlatList, ListRenderItemInfo, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddSymbolForm } from '../components/AddSymbolForm';
import { ConnectionBanner } from '../components/ConnectionBanner';
import { EmptyState } from '../components/EmptyState';
import { MarketPill } from '../components/MarketPill';
import { StockRow } from '../components/StockRow';
import { CLOCK_TICK_MS } from '../constants/Constants';
import { ConnectionStatus, EmptyReason } from '../constants/Enums';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { useAddSymbol } from '../hooks/useAddSymbol';
import { useConfirmExit } from '../hooks/useConfirmExit';
import { useConnectionStatus } from '../hooks/useConnectionStatus';
import { useNow } from '../hooks/useNow';
import { useQuotes } from '../hooks/useQuotes';
import { useRefreshQuotes } from '../hooks/useRefreshQuotes';
import { useWatchlist } from '../hooks/useWatchlist';
import { formatAgo, formatTime } from '../logic/format';
import { getMarketSession } from '../logic/market';

const NO_SYMBOLS: string[] = [];

export const WatchlistScreen = () => {
  const insets = useSafeAreaInsets();
  const now = useNow(CLOCK_TICK_MS);
  const watchlist = useWatchlist();
  const symbols = watchlist.symbols ?? NO_SYMBOLS;
  const { states, lastUpdatedAt, isApiFailing } = useQuotes(symbols, now);
  const status = useConnectionStatus(isApiFailing);
  const addForm = useAddSymbol(watchlist);
  const { isRefreshing, refresh } = useRefreshQuotes();
  const session = getMarketSession(now);
  const isOffline = status === ConnectionStatus.Offline;
  const isOfflineWithNoPrices = isOffline && lastUpdatedAt === null && symbols.length > 0;

  useConfirmExit();

  const renderRow = ({ item }: ListRenderItemInfo<string>) => (
    <StockRow symbol={item} state={states[item]} now={now} onRemove={watchlist.remove} />
  );

  const renderList = () => {
    if (watchlist.symbols === null) {
      return <ActivityIndicator style={styles.loader} color={Theme.colors.textMuted} />;
    }

    if (isOfflineWithNoPrices) {
      return <EmptyState reason={EmptyReason.OfflineNoData} />;
    }

    return (
      <FlatList
        data={symbols}
        keyExtractor={(symbol) => symbol}
        renderItem={renderRow}
        ListEmptyComponent={<EmptyState reason={EmptyReason.NoSymbols} />}
        contentContainerStyle={{ paddingBottom: insets.bottom }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refresh}
            tintColor={Theme.colors.textMuted}
            colors={[Theme.colors.accent]}
            progressBackgroundColor={Theme.colors.surface}
          />
        }
      />
    );
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title} accessibilityRole="header">
          {Strings.header.title}
        </Text>
        <MarketPill session={session} now={now} />
        <Text style={styles.subtitle}>
          {Strings.market.hours(formatTime(session.opensAt), formatTime(session.closesAt))}
        </Text>
        <Text style={styles.subtitle}>
          {lastUpdatedAt === null
            ? Strings.header.subtitle
            : Strings.header.checkedAgo(formatAgo(lastUpdatedAt, now))}
        </Text>
      </View>

      <ConnectionBanner status={status} lastUpdatedAt={lastUpdatedAt} now={now} />
      <AddSymbolForm form={addForm} isOffline={isOffline} />
      <View style={styles.divider} />

      {renderList()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: Theme.contentMaxWidth,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: Theme.spacing.lg,
    paddingBottom: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  title: {
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.xl,
    fontWeight: '800',
  },
  subtitle: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.sm,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Theme.colors.border,
  },
  loader: {
    marginTop: Theme.spacing.xl,
  },
});
