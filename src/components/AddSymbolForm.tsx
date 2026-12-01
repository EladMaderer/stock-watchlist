import { isEmpty, trim } from 'lodash';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MAX_SYMBOL_INPUT_LENGTH } from '../constants/Constants';
import { Strings } from '../constants/Strings';
import { Theme } from '../constants/Theme';
import { AddSymbolFormProps } from '../types/types';

export const AddSymbolForm = ({ form, isOffline }: AddSymbolFormProps) => {
  const [input, setInput] = useState<string>(Strings.empty);
  const { submit, isChecking, error, clearError } = form;
  const isDisabled = isOffline || isChecking || isEmpty(trim(input));

  const handleChange = (text: string): void => {
    setInput(text);

    if (error !== null) {
      clearError();
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (isDisabled) {
      return;
    }

    const isAdded = await submit(input);

    if (isAdded) {
      setInput(Strings.empty);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={handleChange}
          onSubmitEditing={handleSubmit}
          accessibilityLabel={Strings.addForm.inputLabel}
          placeholder={Strings.addForm.placeholder}
          placeholderTextColor={Theme.colors.textMuted}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          maxLength={MAX_SYMBOL_INPUT_LENGTH}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isChecking ? Strings.addForm.checking : Strings.addForm.addButton}
          accessibilityState={{ disabled: isDisabled, busy: isChecking }}
          disabled={isDisabled}
          onPress={handleSubmit}
          style={({ pressed }) => [styles.button, isDisabled && styles.buttonDisabled, pressed && styles.pressed]}
        >
          {isChecking ? (
            <ActivityIndicator color={Theme.colors.onAccent} />
          ) : (
            <Text style={styles.buttonText}>{Strings.addForm.addButton}</Text>
          )}
        </Pressable>
      </View>

      {error !== null && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {Strings.addForm.errors[error]}
        </Text>
      )}
      {error === null && isOffline && <Text style={styles.hint}>{Strings.addForm.offlineHint}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  input: {
    flex: 1,
    height: Theme.touchTarget,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Theme.colors.border,
    backgroundColor: Theme.colors.surface,
    color: Theme.colors.text,
    fontSize: Theme.fontSizes.md,
    fontWeight: '600',
    letterSpacing: Theme.letterSpacing.symbol,
  },
  button: {
    minWidth: Theme.touchTarget * 2,
    height: Theme.touchTarget,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
  },
  buttonDisabled: {
    opacity: Theme.staleOpacity,
  },
  pressed: {
    opacity: Theme.pressedOpacity,
  },
  buttonText: {
    color: Theme.colors.onAccent,
    fontSize: Theme.fontSizes.md,
    fontWeight: '700',
  },
  error: {
    color: Theme.colors.down,
    fontSize: Theme.fontSizes.sm,
  },
  hint: {
    color: Theme.colors.textMuted,
    fontSize: Theme.fontSizes.sm,
  },
});
