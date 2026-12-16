import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, StyleSheet, Switch, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { disableCloseReminder, enableCloseReminder } from '@/data/close-reminder-repository';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';

export type DeviceSectionProps = ViewProps;

interface BiometricSupport {
  hasHardware: boolean;
  methodLabel: string;
  enrolled: boolean;
}

/** Device bento: Face ID / Touch ID lock + monthly close reminder. */
export function DeviceSection({ style, ...rest }: DeviceSectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { settings, setBiometricLock, setCloseReminder } = useSettings();
  const [support, setSupport] = useState<BiometricSupport | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [denied, setDenied] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const types = hasHardware
          ? await LocalAuthentication.supportedAuthenticationTypesAsync()
          : [];
        const enrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
        const methodLabel = types.includes(
          LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
        )
          ? 'Face ID'
          : 'Touch ID';
        if (!cancelled) {
          setSupport({ hasHardware, methodLabel, enrolled });
        }
      } catch {
        if (!cancelled) {
          setSupport({ hasHardware: false, methodLabel: 'Face ID', enrolled: false });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleLock = async (value: boolean) => {
    try {
      await setBiometricLock(value);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('ajustes.errors.saveFailed'));
    }
  };

  const toggleReminder = async (value: boolean) => {
    setReminderBusy(true);
    try {
      if (value) {
        const granted = await enableCloseReminder(
          t('notifications.closeReminder.title'),
          t('notifications.closeReminder.body'),
        );
        if (!granted) {
          setDenied(true);
          AccessibilityInfo.announceForAccessibility(t('ajustes.reminder.denied'));
          return;
        }
        setDenied(false);
        await setCloseReminder(true);
      } else {
        await disableCloseReminder();
        await setCloseReminder(false);
      }
    } catch {
      // Stored setting unchanged; switch keeps stored value.
    } finally {
      setReminderBusy(false);
    }
  };

  const method = support?.methodLabel ?? 'Face ID';

  return (
    <View style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('ajustes.device.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {support == null ? null : support.hasHardware ? (
          <View style={styles.switchRow}>
            <ThemedText type="smallBold" style={styles.switchLabel} numberOfLines={1}>
              {t('ajustes.security.biometric.label', { method })}
            </ThemedText>
            <Switch
              accessibilityLabel={t('ajustes.security.biometric.label', { method })}
              accessibilityHint={t('ajustes.security.biometric.description', { method })}
              trackColor={{ true: theme.accent }}
              onValueChange={(value) => void toggleLock(value)}
              value={settings.biometricLock}
            />
          </View>
        ) : (
          <ThemedText type="small" themeColor="textSecondary">
            {t('ajustes.security.biometric.unavailable')}
          </ThemedText>
        )}

        {support?.hasHardware && !support.enrolled && (
          <ThemedText type="small" themeColor="textSecondary">
            {t('ajustes.security.biometric.unenrolled', { method })}
          </ThemedText>
        )}

        <View
          style={[
            styles.switchRow,
            support?.hasHardware === true && {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.backgroundSelected,
              paddingTop: Spacing.two,
            },
          ]}>
          <ThemedText type="smallBold" style={styles.switchLabel} numberOfLines={2}>
            {t('ajustes.reminder.label')}
          </ThemedText>
          <Switch
            value={settings.closeReminder}
            disabled={reminderBusy}
            onValueChange={(value) => void toggleReminder(value)}
            accessibilityLabel={t('ajustes.reminder.label')}
            accessibilityHint={t('ajustes.reminder.help')}
          />
        </View>

        {denied && (
          <ThemedText type="small" themeColor="danger">
            {t('ajustes.reminder.denied')}
          </ThemedText>
        )}
        {saveFailed && (
          <ThemedText type="small" themeColor="danger">
            {t('ajustes.errors.saveFailed')}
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    minHeight: 44,
  },
  switchLabel: {
    flex: 1,
    flexShrink: 1,
  },
});
