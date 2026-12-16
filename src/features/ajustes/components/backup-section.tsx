import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatISODate } from '@/utils/dates';

import { useBackup, type BackupError } from '../hooks/use-backup';

export type BackupSectionProps = ViewProps;

/** "Datos" section of Ajustes: export backup/CSV and restore from a file. */
export function BackupSection({ style, ...rest }: BackupSectionProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const {
    lastBackupAt,
    busy,
    error,
    restored,
    candidate,
    exportBackup,
    exportCsv,
    pickRestoreFile,
    confirmRestore,
    cancelRestore,
  } = useBackup();

  // Screen-reader users get the outcome without hunting for the inline text.
  useEffect(() => {
    if (restored) {
      AccessibilityInfo.announceForAccessibility(t('ajustes.data.restore.done'));
    }
  }, [restored, t]);
  useEffect(() => {
    if (error != null) {
      AccessibilityInfo.announceForAccessibility(t(`ajustes.data.errors.${errorKeyOf(error)}`));
    }
  }, [error, t]);

  const formatDay = (timestampISO: string) => formatISODate(timestampISO.slice(0, 10));

  return (
    <View style={[styles.container, style]} {...rest}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {t('ajustes.data.title')}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        <ActionRow
          title={t('ajustes.data.exportBackup.title')}
          description={t('ajustes.data.exportBackup.description')}
          hint={
            lastBackupAt != null
              ? t('ajustes.data.exportBackup.last', { date: formatDay(lastBackupAt) })
              : t('ajustes.data.exportBackup.never')
          }
          onPress={exportBackup}
          disabled={busy != null || candidate != null}
          busy={busy === 'exportJson'}
        />
        <ActionRow
          title={t('ajustes.data.exportCsv.title')}
          description={t('ajustes.data.exportCsv.description')}
          onPress={exportCsv}
          disabled={busy != null || candidate != null}
          busy={busy === 'exportCsv'}
        />
        <ActionRow
          title={t('ajustes.data.restore.title')}
          description={t('ajustes.data.restore.description')}
          onPress={pickRestoreFile}
          disabled={busy != null || candidate != null}
          busy={busy === 'restore' && candidate == null}
        />

        {candidate != null && (
          <View
            style={[styles.preview, { backgroundColor: theme.backgroundSelected }]}
            accessibilityLiveRegion="polite">
            <ThemedText type="smallBold">{t('ajustes.data.restore.previewTitle')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('ajustes.data.restore.movements', { count: candidate.preview.movementCount })}
              {candidate.preview.firstDateISO != null && candidate.preview.lastDateISO != null
                ? ` (${formatISODate(candidate.preview.firstDateISO)} – ${formatISODate(candidate.preview.lastDateISO)})`
                : ''}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('ajustes.data.restore.details', {
                budgets: candidate.preview.budgetCount,
                recurring: candidate.preview.recurringCount,
              })}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('ajustes.data.restore.exportedAt', {
                date: formatDay(candidate.preview.exportedAt),
              })}
            </ThemedText>
            <ThemedText type="small" themeColor="danger">
              {t('ajustes.data.restore.warning')}
            </ThemedText>
            <View style={styles.previewActions}>
              <Pressable
                accessibilityRole="button"
                disabled={busy != null}
                onPress={confirmRestore}
                style={({ pressed }) => [
                  styles.previewButton,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                ]}>
                {busy === 'restore' ? (
                  <ActivityIndicator size="small" color={theme.onAccent} />
                ) : (
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {t('ajustes.data.restore.confirm')}
                  </ThemedText>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy != null}
                onPress={cancelRestore}
                style={({ pressed }) => [
                  styles.previewButton,
                  { backgroundColor: theme.background },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold">{t('ajustes.data.restore.cancel')}</ThemedText>
              </Pressable>
            </View>
          </View>
        )}

        {restored && (
          <ThemedText type="small" themeColor="accentText">
            {t('ajustes.data.restore.done')}
          </ThemedText>
        )}
        {error != null && (
          <ThemedText type="small" themeColor="danger">
            {t(`ajustes.data.errors.${errorKeyOf(error)}`)}
          </ThemedText>
        )}
      </ThemedView>
    </View>
  );
}

/** Collapses parse failures into one user-facing message. */
function errorKeyOf(error: BackupError): string {
  switch (error) {
    case 'exportFailed':
    case 'restoreFailed':
    case 'unsupportedVersion':
      return error;
    default:
      return 'invalidFile';
  }
}

interface ActionRowProps {
  title: string;
  description: string;
  hint?: string;
  onPress: () => void;
  disabled: boolean;
  busy: boolean;
}

function ActionRow({ title, description, hint, onPress, disabled, busy }: ActionRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: theme.backgroundSelected },
        pressed && styles.pressed,
      ]}>
      <View style={styles.rowText}>
        <ThemedText type="smallBold" numberOfLines={1}>
          {title}
        </ThemedText>
        {hint != null && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {hint}
          </ThemedText>
        )}
      </View>
      {busy && <ActivityIndicator size="small" color={theme.accent} />}
    </Pressable>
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
  rowText: {
    flex: 1,
    gap: Spacing.half,
  },
  preview: {
    borderRadius: Radius.control,
    padding: Spacing.three,
    gap: Spacing.one,
  },
  previewActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  previewButton: {
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    minHeight: 44,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
