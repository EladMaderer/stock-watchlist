import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PriceDirection, QuoteStatus } from '../constants/Enums';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { describeChange, formatAsOf, formatPercent, formatPrice, getPriceDirection } from '../logic/format';
import { QuoteState, StockRowProps } from '../types/types';

const DIRECTION_STYLES = {
  [PriceDirection.Up]: { color: Theme.colors.up, backgroundColor: Theme.colors.upTint },
  [PriceDirection.Down]: { color: Theme.colors.down, backgroundColor: Theme.colors.downTint },
  [PriceDirection.Flat]: { color: Theme.colors.textMuted, backgroundColor: Theme.colors.flatTint },
};

const renderValues = (state: QuoteState): ReactNode => {
  switch (state.status) {
    case QuoteStatus.Loading:
      return <Text style={styles.placeholder}>{Strings.row.loading}</Text>;

    case QuoteStatus.Error:
      return <Text style={styles.placeholder}>{Strings.row.errors[state.reason]}</Text>;

    case QuoteStatus.Success: {
      const { color, backgroundColor } = DIRECTION_STYLES[getPriceDirection(state.quote.changePercent)];

      return (
        <View style={[styles.values, state.isStale && styles.stale]}>
          <Text style={styles.price}>{formatPrice(state.quote.price)}</Text>
          <View style={[styles.changePill, { backgroundColor }]}>
            <Text
              style={[styles.change, { color }]}
              accessibilityLabel={describeChange(state.quote.changePercent)}
            >
              {formatPercent(state.quote.changePercent)}
            </Text>
          </View>
        </View>
      );
    }
  }
};

export const StockRow = ({ symbol, state, now, onRemove }: StockRowProps) => {
  const isSuccess = state.status === QuoteStatus.Success;

  return (
    <View style={styles.row}>
      <View style={styles.identity}>
        <View style={styles.symbolLine}>
          <Text style={styles.symbol}>{symbol}</Text>
          {isSuccess && state.isStale && <Text style={styles.staleTag}>{Strings.row.stale}</Text>}
        </View>
        {isSuccess && (
          <Text style={styles.asOf}>
            {`${Strings.row.asOf} ${formatAsOf(state.quote.quoteTime, now)}`}
          </Text>
        )}
      </View>

      {renderValues(state)}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${Strings.row.remove} ${symbol}`}
        onPress={() => onRemove(symbol)}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <Text style={styles.removeIcon}>{Strings.row.removeIcon}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    paddingLeft: Theme.spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.border,
  },
  identity: {
    flex: 1,
    gap: Theme.spacing.xs,
  },
  symbolLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  symbol: {
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.lg,
    fontWeight: '700',
    letterSpacing: Theme.letterSpacing.symbol,
  },
  staleTag: {
    color: Theme.colors.warning,
    fontSize: Theme.fontSizes.xs,
    fontWeight: '600',
    letterSpacing: Theme.letterSpacing.label,
    textTransform: 'uppercase',
  },
  asOf: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.xs,
  },
  values: {
    alignItems: 'flex-end',
    gap: Theme.spacing.xs,
  },
  stale: {
    opacity: Theme.staleOpacity,
  },
  price: {
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.lg,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  changePill: {
    borderRadius: Theme.radius.sm,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xxs,
  },
  change: {
    fontSize: Theme.fontSizes.sm,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  placeholder: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.sm,
  },
  removeButton: {
    width: Theme.touchTarget,
    height: Theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: Theme.spacing.xs,
  },
  pressed: {
    opacity: Theme.pressedOpacity,
  },
  removeIcon: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.md,
  },
});
