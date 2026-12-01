import { StyleSheet, Text, View } from 'react-native';

import { ConnectionStatus } from '../constants/Enums';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { StatusPillProps } from '../types/types';

const STATUS_COLORS = {
  [ConnectionStatus.Online]: { color: Theme.colors.up, backgroundColor: Theme.colors.upTint },
  [ConnectionStatus.Offline]: { color: Theme.colors.warning, backgroundColor: Theme.colors.warningTint },
  [ConnectionStatus.ApiFailing]: { color: Theme.colors.info, backgroundColor: Theme.colors.infoTint },
};

export const StatusPill = ({ status }: StatusPillProps) => {
  const { color, backgroundColor } = STATUS_COLORS[status];

  return (
    <View style={[styles.pill, { backgroundColor }]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{Strings.status[status]}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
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
