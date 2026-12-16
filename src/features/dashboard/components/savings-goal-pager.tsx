import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewProps,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import type { GoalsSummary } from '@/core/goals';
import type { ResolvedSalaryOrigin } from '@/core/hierarchy';
import type { SavingsCardPin } from '@/data/settings-repository';
import { useTheme } from '@/hooks/use-theme';

import { PersonalGoalsCard } from './personal-goals-card';
import { SavingsGoalProgressCard } from './savings-goal-progress-card';

export type SavingsGoalPagerProps = ViewProps & {
  /** Card shown first (the "principal"). Swiping never changes it — only
   * the pin button does (a chosen value never changes on its own). */
  pinned: SavingsCardPin;
  onPin: (pin: SavingsCardPin) => Promise<void>;
  /** The monthly 50/30/20 card's data (see SavingsGoalProgressCard). */
  monthlyGoalCents: number | null;
  monthlySavedCents: number;
  monthlySalarySource?: ResolvedSalaryOrigin | null;
  /** Month label the card cites when the salary is the registered nómina. */
  monthLabel?: string;
  /** The personal-goals card's aggregate. */
  goals: GoalsSummary;
};

/**
 * The savings-goal slot as a two-page swipe: the monthly 50/30/20 goal and
 * the personal goals, with page dots and a pin that anchors one of them as
 * the principal (the page the Dashboard opens on).
 */
export function SavingsGoalPager({
  pinned,
  onPin,
  monthlyGoalCents,
  monthlySavedCents,
  monthlySalarySource,
  monthLabel,
  goals,
  style,
  ...rest
}: SavingsGoalPagerProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  const scrollRef = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(0);

  const order: SavingsCardPin[] = pinned === 'goals' ? ['goals', 'monthly'] : ['monthly', 'goals'];

  // A new pin reorders the pages so the principal leads. The just-pinned
  // card is the one on screen, so the unanimated jump to page 0 keeps the
  // very same card in place — no visual shuffle. The page index resets as a
  // render-phase state adjustment (the React-sanctioned alternative to
  // setState-in-effect); only the scroll — an external system — stays in
  // the effect.
  const [lastPinned, setLastPinned] = useState(pinned);
  if (pinned !== lastPinned) {
    setLastPinned(pinned);
    setPage(0);
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [pinned]);

  const handleMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) {
      setPage(Math.round(event.nativeEvent.contentOffset.x / width));
    }
  };

  const visible = order[Math.min(Math.max(0, page), order.length - 1)];
  const isPinnedVisible = visible === pinned;

  return (
    <View
      style={[styles.container, style]}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      {...rest}>
      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}>
          {order.map((key) => (
            <View key={key} style={{ width }}>
              {key === 'monthly' ? (
                <SavingsGoalProgressCard
                  goalCents={monthlyGoalCents}
                  savedCents={monthlySavedCents}
                  salarySource={monthlySalarySource}
                  monthLabel={monthLabel}
                />
              ) : (
                <PersonalGoalsCard summary={goals} />
              )}
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.controls}>
        {/* Symmetric side zones keep the dots centered on the card. */}
        <View style={styles.side} />
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={t('dashboard.savingsPager.a11yPage', {
            current: page + 1,
            total: order.length,
          })}>
          {order.map((key, index) => (
            <View
              key={key}
              style={[
                styles.dot,
                {
                  backgroundColor: index === page ? theme.accent : theme.backgroundSelected,
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.sideEnd}>
          <Pressable
            disabled={isPinnedVisible}
            onPress={() => void onPin(visible)}
            accessibilityRole="button"
            accessibilityLabel={t(
              isPinnedVisible
                ? 'dashboard.savingsPager.a11yPinned'
                : 'dashboard.savingsPager.a11yPin',
            )}
            style={({ pressed }) => [styles.pinButton, pressed && styles.pressed]}>
            <ThemedText type="small" themeColor={isPinnedVisible ? 'textSecondary' : 'accent'}>
              {t(isPinnedVisible ? 'dashboard.savingsPager.pinned' : 'dashboard.savingsPager.pin')}
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  side: {
    flex: 1,
  },
  sideEnd: {
    flex: 1,
    alignItems: 'flex-end',
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: Radius.pill,
  },
  pinButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
