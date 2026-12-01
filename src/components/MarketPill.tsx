import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { formatUpcoming } from '../logic/format';
import { MarketPillProps } from '../types/types';

export const MarketPill = ({ session, now }: MarketPillProps) => {
  const color = session.isOpen ? Theme.colors.up : Theme.colors.textMuted;
  const backgroundColor = session.isOpen ? Theme.colors.upTint : Theme.colors.flatTint;

  const label = session.isOpen
    ? Strings.market.open(formatUpcoming(session.closesAt, now))
    : Strings.market.closed(formatUpcoming(session.opensAt, now));

  return (
    <View style={[styles.pill, { backgroundColor }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Theme.spacing.xs,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xxs,
    borderRadius: Theme.radius.sm,
  },
  dot: {
    width: Theme.statusDotSize,
    height: Theme.statusDotSize,
    borderRadius: Theme.statusDotSize / 2,
  },
  label: {
    fontSize: Theme.fontSizes.xs,
    fontWeight: '700',
    letterSpacing: Theme.letterSpacing.label,
    textTransform: 'uppercase',
  },
});
