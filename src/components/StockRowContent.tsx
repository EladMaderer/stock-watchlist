import { ReactNode } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { PriceDirection, QuoteStatus } from '../constants/Enums';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { usePriceFlash } from '../hooks/usePriceFlash';
import { describeChange, formatAsOf, formatPercent, formatPrice, getPriceDirection } from '../logic/format';
import { PriceFlash, QuoteState, StockRowContentProps } from '../types/types';

const DIRECTION_STYLES = {
  [PriceDirection.Up]: { color: Theme.colors.up, backgroundColor: Theme.colors.upTint },
  [PriceDirection.Down]: { color: Theme.colors.down, backgroundColor: Theme.colors.downTint },
  [PriceDirection.Flat]: { color: Theme.colors.textMuted, backgroundColor: Theme.colors.flatTint },
};

const renderValues = (state: QuoteState, flash: PriceFlash): ReactNode => {
  switch (state.status) {
    case QuoteStatus.Loading:
      return <Text style={styles.placeholder}>{Strings.row.loading}</Text>;

    case QuoteStatus.Error:
      return <Text style={styles.placeholder}>{Strings.row.errors[state.reason]}</Text>;

    case QuoteStatus.Success: {
      const { color, backgroundColor } = DIRECTION_STYLES[getPriceDirection(state.quote.changePercent)];

      return (
        <View style={[styles.values, state.isStale && styles.stale]}>
          <View style={styles.priceBox}>
            <Animated.View
              pointerEvents="none"
              style={[styles.flash, { backgroundColor: Theme.colors.upFlash, opacity: flash.upOpacity }]}
            />
            <Animated.View
              pointerEvents="none"
              style={[styles.flash, { backgroundColor: Theme.colors.downFlash, opacity: flash.downOpacity }]}
            />
            <Text style={styles.price}>{formatPrice(state.quote.price)}</Text>
          </View>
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

export const StockRowContent = ({ symbol, state, now, trailing }: StockRowContentProps) => {
  const isSuccess = state.status === QuoteStatus.Success;
  const flash = usePriceFlash(isSuccess ? state.quote.price : null);

  return (
    <View style={[styles.row, trailing === undefined && styles.rowWithoutTrailing]}>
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

      {renderValues(state, flash)}
      {trailing}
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
    backgroundColor: Theme.colors.background,
  },
  rowWithoutTrailing: {
    paddingRight: Theme.spacing.lg,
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
  priceBox: {
    paddingHorizontal: Theme.spacing.xs,
    borderRadius: Theme.radius.sm,
  },
  flash: {
    ...StyleSheet.absoluteFill,
    borderRadius: Theme.radius.sm,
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
});
