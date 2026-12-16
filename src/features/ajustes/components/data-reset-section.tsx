import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { wipeAllData } from '@/data/reset-repository';
import { useTheme } from '@/hooks/use-theme';

export type DataResetSectionProps = ViewProps;

type ResetState = 'idle' | 'busy' | 'done' | 'error';

/**
 * Destructive wipe of user-created data. Settings preserved.
 * Compact row — detail lives in the confirm alert + a11y hint.
 */
export function DataResetSection({ style, ...rest }: DataResetSectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [state, setState] = useState<ResetState>('idle');

  const runWipe = async () => {
    setState('busy');
    try {
      await wipeAllData();
      setState('done');
      AccessibilityInfo.announceForAccessibility(t('ajustes.reset.done'));
    } catch {
      setState('error');
      AccessibilityInfo.announceForAccessibility(t('ajustes.reset.error'));
    }
  };

  const confirm = () => {
    Alert.alert(t('ajustes.reset.confirmTitle'), t('ajustes.reset.warning'), [
      { text: t('ajustes.reset.cancel'), style: 'cancel' },
      { text: t('ajustes.reset.confirm'), style: 'destructive', onPress: () => void runWipe() },
    ]);
  };

  const busy = state === 'busy';

  return (
    <View style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('ajustes.reset.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ajustes.reset.action')}
          accessibilityHint={`${t('ajustes.reset.description')} ${t('ajustes.reset.hint')}`}
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={confirm}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: theme.backgroundSelected },
            pressed && styles.pressed,
          ]}>
          <ThemedText type="smallBold" themeColor="danger" style={styles.label} numberOfLines={1}>
            {t('ajustes.reset.action')}
          </ThemedText>
          {busy && <ActivityIndicator size="small" color={theme.danger} />}
        </Pressable>

        {state === 'done' && (
          <ThemedText type="small" themeColor="accentText">
            {t('ajustes.reset.done')}
          </ThemedText>
        )}
        {state === 'error' && (
          <ThemedText type="small" themeColor="danger">
            {t('ajustes.reset.error')}
          </ThemedText>
        )}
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
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
  },
  label: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
