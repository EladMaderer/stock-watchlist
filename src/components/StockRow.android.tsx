import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { StockRowProps } from '../types/types';
import { StockRowContent } from './StockRowContent';

// Swipe left reveals Remove; a second tap removes, so an accidental swipe never deletes.
export const StockRow = ({ symbol, state, now, onRemove }: StockRowProps) => {
  const removeLabel = `${Strings.row.remove} ${symbol}`;

  return (
    <ReanimatedSwipeable
      friction={Theme.swipeFriction}
      rightThreshold={Theme.swipeActionWidth / 2}
      overshootRight={false}
      renderRightActions={() => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={removeLabel}
          onPress={() => onRemove(symbol)}
          style={styles.removeAction}
        >
          <Text style={styles.removeText}>{Strings.row.remove}</Text>
        </Pressable>
      )}
    >
      <View
        accessible
        accessibilityActions={[{ name: Strings.row.removeActionName, label: removeLabel }]}
        onAccessibilityAction={() => onRemove(symbol)}
      >
        <StockRowContent symbol={symbol} state={state} now={now} />
      </View>
    </ReanimatedSwipeable>
  );
};

const styles = StyleSheet.create({
  removeAction: {
    width: Theme.swipeActionWidth,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.down,
  },
  removeText: {
    color: Theme.colors.onAccent,
    fontSize: Theme.fontSizes.md,
    fontWeight: '700',
  },
});
