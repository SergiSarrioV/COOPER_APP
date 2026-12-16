import { useTranslation } from 'react-i18next';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type LayoutGearButtonProps = {
  onPress: () => void;
};

/** Header chip that opens the free Panel layout sheet. */
export function LayoutGearButton({ onPress }: LayoutGearButtonProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('dashboard.layout.open')}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
      ]}>
      {Platform.OS === 'ios' ? (
        <SymbolView name="slider.horizontal.3" tintColor={theme.text} style={styles.icon} />
      ) : (
        <ThemedText type="smallBold">☰</ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: Radius.pill,
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 18,
    height: 18,
  },
  pressed: {
    opacity: 0.7,
  },
});
