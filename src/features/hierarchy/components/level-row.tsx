import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Entrance } from '@/components/entrance';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import type { CurrencyCode } from '@/core/currency';
import type { LevelStatus } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { useTheme } from '@/hooks/use-theme';
import { formatCentsAsCurrency } from '@/utils/money';

export type LevelRowProps = ViewProps & {
  level: LevelStatus;
};

/**
 * Compact level line (Dashboard row idiom): numeral, name and state — the
 * methodology copy stays out of sight until the row is expanded with a tap.
 */
export function LevelRow({ level, style, ...rest }: LevelRowProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const [expanded, setExpanded] = useState(false);

  const isCurrent = level.state === 'current';
  const isLocked = level.state === 'locked';

  const name = t(`hierarchy.levels.${level.id}.name`);
  const nameColor: ThemeColor = isLocked ? 'textSecondary' : 'text';
  const description = t(`hierarchy.levels.${level.id}.description`, {
    amount:
      level.targetCents != null
        ? formatCentsAsCurrency(level.targetCents, i18n.language, currency)
        : '',
  });
  const amountLine = getAmountLine(level, t, i18n.language, currency);

  return (
    <ThemedView type="backgroundElement" style={[styles.container, style]} {...rest}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${name}. ${t(`hierarchy.state.${level.state}`)}`}
        onPress={() => setExpanded((current) => !current)}
        style={({ pressed }) => [styles.rowPressable, pressed && styles.pressed]}>
        <View style={styles.headerRow}>
          <ThemedText
            type="display"
            themeColor="text"
            style={[styles.numeral, isLocked && styles.lockedNumeral]}>
            {level.index}
          </ThemedText>
          <ThemedText type="smallBold" themeColor={nameColor} style={styles.name} numberOfLines={1}>
            {name}
          </ThemedText>
          {isCurrent ? (
            <View style={[styles.stateChip, { backgroundColor: theme.accentSoft }]}>
              <ThemedText type="smallBold" style={styles.stateLabel}>
                {t('hierarchy.state.current')}
              </ThemedText>
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary" style={styles.stateLabel}>
              {t(`hierarchy.state.${level.state}`)}
            </ThemedText>
          )}
        </View>
      </Pressable>

      {expanded && (
        <Entrance style={styles.detail}>
          <ThemedText type="small" themeColor="textSecondary">
            {description}
          </ThemedText>
          {amountLine != null && (
            <ThemedText type="smallBold" themeColor={nameColor} style={styles.amountLine}>
              {amountLine}
            </ThemedText>
          )}
        </Entrance>
      )}
    </ThemedView>
  );
}

function getAmountLine(
  level: LevelStatus,
  t: (key: string, options?: Record<string, unknown>) => string,
  languageTag: string,
  currency: CurrencyCode,
): string | null {
  if (level.id === 'expensiveDebts') {
    if (level.remainingCents != null && level.remainingCents > 0) {
      return t('hierarchy.progress.debtRemaining', {
        amount: formatCentsAsCurrency(level.remainingCents, languageTag, currency),
      });
    }
    return null;
  }

  if (level.remainingCents != null && level.remainingCents > 0) {
    return t('hierarchy.progress.remaining', {
      amount: formatCentsAsCurrency(level.remainingCents, languageTag, currency),
    });
  }

  if (level.targetCents != null) {
    return t('hierarchy.progress.target', {
      amount: formatCentsAsCurrency(level.targetCents, languageTag, currency),
    });
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.control,
  },
  rowPressable: {
    padding: Spacing.three,
    minHeight: 44,
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  numeral: {
    // Compact-row numeral: keeps the rounded/tabular display look at line size.
    fontSize: 20,
    lineHeight: 24,
    minWidth: Spacing.four,
  },
  // Locked rows dim only the decorative numeral — dimming the text would
  // stack with textSecondary and fall below AA contrast (MASTER locked recipe).
  lockedNumeral: {
    opacity: 0.55,
  },
  name: {
    flex: 1,
  },
  stateChip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    flexShrink: 1,
  },
  stateLabel: {
    flexShrink: 1,
  },
  detail: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.one,
  },
  amountLine: {
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.7,
  },
});
