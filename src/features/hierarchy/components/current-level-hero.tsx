import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AccentOverlay, Radius, Spacing } from '@/constants/theme';
import type { LevelStatus } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { formatCentsAsCurrency } from '@/utils/money';

import { LevelProgressBar } from './level-progress-bar';

export type CurrentLevelHeroProps = ViewProps & {
  /** The level the user should focus on now (state 'current'). */
  level: LevelStatus;
};

/**
 * The screen's hero (MASTER: one accent surface per screen): the goal the
 * user is chasing now, with the missing amount as the big rounded number —
 * same idiom as the Dashboard's hero TotalCard.
 */
export function CurrentLevelHero({ level, style, ...rest }: CurrentLevelHeroProps) {
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();

  const name = t(`hierarchy.levels.${level.id}.name`);
  const remaining =
    level.remainingCents != null && level.remainingCents > 0
      ? formatCentsAsCurrency(level.remainingCents, i18n.language, currency)
      : null;
  const caption =
    level.id === 'expensiveDebts'
      ? t('hierarchy.progress.debtRemainingCaption')
      : t('hierarchy.progress.remainingCaption');
  const description = t(`hierarchy.levels.${level.id}.description`, {
    amount:
      level.targetCents != null
        ? formatCentsAsCurrency(level.targetCents, i18n.language, currency)
        : '',
  });

  return (
    <ThemedView
      type="accent"
      accessible
      accessibilityLabel={
        remaining != null
          ? `${t('hierarchy.currentLevel', { index: level.index })}: ${name}. ${caption}: ${remaining}`
          : `${t('hierarchy.currentLevel', { index: level.index })}: ${name}. ${description}`
      }
      style={[styles.container, style]}
      {...rest}>
      <View style={styles.headerRow}>
        <ThemedText type="smallBold" themeColor="onAccent" style={styles.levelLabel}>
          {t('hierarchy.currentLevel', { index: level.index })}
        </ThemedText>
        <View style={styles.stateChip}>
          <ThemedText type="smallBold" themeColor="onAccent" style={styles.stateLabel}>
            {t('hierarchy.state.current')}
          </ThemedText>
        </View>
      </View>

      <ThemedText type="subtitle" themeColor="onAccent">
        {name}
      </ThemedText>

      {remaining != null ? (
        <View>
          <ThemedText type="smallBold" themeColor="onAccent">
            {caption}
          </ThemedText>
          <ThemedText
            type="display"
            themeColor="onAccent"
            numberOfLines={1}
            adjustsFontSizeToFit
            style={styles.amount}>
            {remaining}
          </ThemedText>
        </View>
      ) : (
        <ThemedText type="small" themeColor="onAccent">
          {description}
        </ThemedText>
      )}

      {level.progress != null && (
        <LevelProgressBar progress={level.progress} levelName={name} onAccentSurface />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.four,
    borderRadius: Radius.card,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  levelLabel: {
    flexShrink: 1,
  },
  stateChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    backgroundColor: AccentOverlay.chip,
    flexShrink: 1,
  },
  stateLabel: {
    flexShrink: 1,
  },
  amount: {
    fontVariant: ['tabular-nums'],
  },
});
