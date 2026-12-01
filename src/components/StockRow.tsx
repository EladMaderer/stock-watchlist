import { Pressable, StyleSheet, Text } from 'react-native';

import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { StockRowProps } from '../types/types';
import { StockRowContent } from './StockRowContent';

export const StockRow = ({ symbol, state, now, onRemove }: StockRowProps) => (
  <StockRowContent
    symbol={symbol}
    state={state}
    now={now}
    trailing={
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${Strings.row.remove} ${symbol}`}
        onPress={() => onRemove(symbol)}
        style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
      >
        <Text style={styles.removeIcon}>{Strings.row.removeIcon}</Text>
      </Pressable>
    }
  />
);

const styles = StyleSheet.create({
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
