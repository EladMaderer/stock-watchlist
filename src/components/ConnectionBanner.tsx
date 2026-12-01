import { StyleSheet, Text, View } from 'react-native';

import { ConnectionStatus } from '../constants/Enums';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { formatAsOf } from '../logic/format';
import { ConnectionBannerProps } from '../types/types';

export const ConnectionBanner = ({ status, lastUpdatedAt, now }: ConnectionBannerProps) => {
  if (status === ConnectionStatus.Online) {
    return null;
  }

  const isOffline = status === ConnectionStatus.Offline;
  const color = isOffline ? Theme.colors.warning : Theme.colors.info;
  const backgroundColor = isOffline ? Theme.colors.warningTint : Theme.colors.infoTint;
  const label = isOffline ? Strings.banner.offlineLabel : Strings.banner.delayedLabel;

  const offlineMessage =
    lastUpdatedAt === null
      ? Strings.banner.offline
      : Strings.banner.offlineWithTime(formatAsOf(lastUpdatedAt, now));

  return (
    <View style={[styles.banner, { backgroundColor }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.label, { color }]}>{label}</Text>
      <Text style={styles.message}>{isOffline ? offlineMessage : Strings.banner.delayed}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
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
  message: {
    flex: 1,
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.sm,
  },
});
