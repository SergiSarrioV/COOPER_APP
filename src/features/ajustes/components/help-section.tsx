import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

export type HelpSectionProps = ViewProps;

/** Compact help row: replay onboarding. */
export function HelpSection({ style, ...rest }: HelpSectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { setOnboardingDone } = useSettings();

  return (
    <View style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('ajustes.help.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ajustes.help.intro.title')}
          accessibilityHint={t('ajustes.help.intro.description')}
          onPress={() => {
            void setOnboardingDone(false);
          }}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {t('ajustes.help.intro.title')}
          </ThemedText>
        </Pressable>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  row: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
