import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';

export type SoftProInviteProps = ViewProps & {
  title?: string;
};

/**
 * Single discrete Pro invitation for the Panel footer — badge, one line, CTA.
 * No essay: users skim and tap.
 */
export function SoftProInvite({ title, style, ...rest }: SoftProInviteProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { open } = usePaywall();

  return (
    <ThemedView type="backgroundElement" style={[styles.card, style]} {...rest}>
      <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
        <ThemedText type="small" themeColor="accentText">
          ✦ {t('pro.lock.badge')}
        </ThemedText>
      </View>
      <ThemedText type="smallBold">{title ?? t('pro.invite.title')}</ThemedText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('pro.invite.cta')}
        onPress={open}
        hitSlop={8}
        style={({ pressed }) => [styles.cta, pressed && styles.pressed]}>
        <ThemedText type="smallBold" themeColor="accentText">
          {t('pro.invite.cta')}
        </ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  badge: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
  },
  cta: {
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
