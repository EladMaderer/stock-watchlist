import { StyleSheet, Text, View } from 'react-native';

import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { EmptyStateProps } from '../types/types';

export const EmptyState = ({ reason }: EmptyStateProps) => {
  const { title, body } = Strings.emptyState[reason];

  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.xl * 2,
  },
  title: {
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  body: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.md,
    textAlign: 'center',
  },
});
