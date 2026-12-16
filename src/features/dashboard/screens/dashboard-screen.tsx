import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DatePickerButton } from '@/components/date-picker-button';
import { Entrance } from '@/components/entrance';
import { MonthSelector } from '@/components/month-selector';
import { PeriodSelector } from '@/components/period-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import type { CategorySummary, DashboardSectionId } from '@/core/finance';
import { visibleDashboardSections } from '@/core/finance';
import { fxFractionDigits, latestDay, secondarySubtitleMinor } from '@/core/fx';
import { isFeatureLocked } from '@/core/pro';
import { enableCloseReminder } from '@/data/close-reminder-repository';
import { useCurrency } from '@/hooks/use-currency';
import { useEntitlement } from '@/hooks/use-entitlement';
import { useFx } from '@/hooks/use-fx';
import { usePaywall } from '@/hooks/use-paywall';
import { useSettings } from '@/hooks/use-settings';
import { formatDayLong, formatMonthKey, formatRangeLabel } from '@/utils/dates';
import { formatMinorAsCurrency } from '@/utils/money';

import { AutoBudgetSheet } from '../components/auto-budget-sheet';
import { BudgetUsageCard } from '../components/budget-usage-card';
import { CategoryRow } from '../components/category-row';
import { CategoryTile } from '../components/category-tile';
import { ColumnsChart } from '../components/columns-chart';
import { DashboardLayoutSheet } from '../components/dashboard-layout-sheet';
import { ExpenseShareChart } from '../components/expense-share-chart';
import { LayoutGearButton } from '../components/layout-gear-button';
import { MonthGallery } from '../components/month-gallery';
import { MonthlyCheck } from '../components/monthly-check';
import { PendingCloseBanner } from '../components/pending-close-banner';
import { SavingsGoalPager } from '../components/savings-goal-pager';
import { SoftProInvite } from '../components/soft-pro-invite';
import { TotalCard } from '../components/total-card';
import { TotalsStrip } from '../components/totals-strip';
import { WaterfallChart } from '../components/waterfall-chart';
import { useDashboard } from '../hooks/use-dashboard';

export function DashboardScreen() {
  const { t, i18n } = useTranslation();
  const {
    loading,
    months,
    monthKey,
    setMonthKey,
    dateISO,
    setDateISO,
    granularity,
    setGranularity,
    period,
    summary,
    isEmptyMonth,
    series,
    accumulatedCents,
    accumulated,
    waterfall,
    shares,
    savingsGoalCents,
    savingsGoalSource,
    personalGoals,
    saveBudget,
    autoPlan,
    autoCategoryIds,
    setAutoCategoryIds,
    monthClose,
    isClosable,
    pendingCloseKey,
    closeMonth,
    staleDebtCount,
  } = useDashboard();
  const { settings, setCloseReminder, setSavingsCardPin, setDashboardLayout } = useSettings();
  const { currency } = useCurrency();
  const { series: fxSeries } = useFx();
  const { isPro } = useEntitlement();
  const { open: openPaywall } = usePaywall();
  const [autoSheetVisible, setAutoSheetVisible] = useState(false);
  const [layoutSheetVisible, setLayoutSheetVisible] = useState(false);

  const analyticsLocked = isFeatureLocked('analytics', isPro);
  const goalsLocked = isFeatureLocked('goals', isPro);
  const checkLocked = isFeatureLocked('ladder', isPro);
  const showSoftInvite = !isPro;
  const layoutSections = visibleDashboardSections(settings.dashboardLayout);

  const enableReminder = async () => {
    const granted = await enableCloseReminder(
      t('notifications.closeReminder.title'),
      t('notifications.closeReminder.body'),
    );
    if (granted) {
      await setCloseReminder(true);
    }
    return granted;
  };

  if (loading) {
    return <ThemedView style={styles.container} />;
  }

  // Informational secondary currency under the hero — never stored, hidden
  // whenever it cannot be honest (no cached ECB day, same/unsupported base).
  const secondary = settings.secondaryCurrency;
  const secondaryMinor =
    secondary != null
      ? secondarySubtitleMinor(
          summary.remainingCents,
          currency,
          secondary,
          fxSeries != null ? latestDay(fxSeries) : null,
        )
      : null;
  const heroSubtitle =
    secondary != null && secondaryMinor != null
      ? t('dashboard.totals.secondaryApprox', {
          amount: formatMinorAsCurrency(
            secondaryMinor,
            i18n.language,
            secondary,
            fxFractionDigits(secondary),
          ),
        })
      : null;

  const isMonthView = granularity === 'month';
  const periodCaption =
    granularity === 'day'
      ? formatDayLong(dateISO, i18n.language)
      : formatRangeLabel(period.startISO, period.endISO, i18n.language);

  const autoManaged = new Set(autoPlan.managedCategoryIds);
  const budgetGrid = (rows: CategorySummary[]) => (
    <View style={styles.categoryGrid}>
      {rows.map((categorySummary) => (
        <CategoryTile
          key={categorySummary.categoryId}
          summary={categorySummary}
          auto={autoManaged.has(categorySummary.categoryId)}
          onSaveBudget={(amountCents) => saveBudget(categorySummary.categoryId, amountCents)}
        />
      ))}
    </View>
  );

  const renderSection = (id: DashboardSectionId, entranceIndex: number): ReactNode => {
    switch (id) {
      case 'remaining':
        return (
          <Entrance key={id} index={entranceIndex}>
            <TotalCard
              labelKey="remaining"
              amountCents={summary.remainingCents}
              hero
              subtitle={heroSubtitle}
            />
          </Entrance>
        );
      case 'totals':
        return (
          <View key={id} style={styles.sectionStack}>
            <Entrance index={entranceIndex}>
              <TotalsStrip
                items={[
                  { labelKey: 'income', amountCents: summary.incomeCents },
                  { labelKey: 'expense', amountCents: summary.expenseCents },
                  { labelKey: 'savings', amountCents: summary.savingsCents },
                ]}
              />
            </Entrance>
            <Entrance index={entranceIndex}>
              <BudgetUsageCard usage={summary.budgetUsage} />
            </Entrance>
          </View>
        );
      case 'savingsGoals':
        if (goalsLocked) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex}>
            <SavingsGoalPager
              pinned={settings.savingsCardPin}
              onPin={setSavingsCardPin}
              monthlyGoalCents={savingsGoalCents}
              monthlySavedCents={summary.savingsCents}
              monthlySalarySource={savingsGoalSource}
              monthLabel={formatMonthKey(monthKey, i18n.language)}
              goals={personalGoals}
            />
          </Entrance>
        );
      case 'budgetVsReal':
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <View style={styles.sectionHeader}>
              <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
                {t('dashboard.sections.budgetVsReal')}
              </ThemedText>
              <Pressable
                onPress={() =>
                  isFeatureLocked('autoBudget', isPro)
                    ? openPaywall()
                    : setAutoSheetVisible(true)
                }
                accessibilityRole="button"
                accessibilityLabel={t('dashboard.autoBudget.a11y.open')}
                style={({ pressed }) => [styles.autoButton, pressed && styles.pressed]}>
                <ThemedText type="smallBold" themeColor="accentText">
                  ✦ {t('dashboard.autoBudget.configure')}
                </ThemedText>
              </Pressable>
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              {t('dashboard.sections.fixedExpenses')}
            </ThemedText>
            {budgetGrid(summary.fixedExpenses)}
            <ThemedText type="small" themeColor="textSecondary" style={styles.subheading}>
              {t('dashboard.sections.variableExpenses')}
            </ThemedText>
            {budgetGrid(summary.variableExpenses)}
          </Entrance>
        );
      case 'incomeByCategory':
        if (summary.incomes.length === 0) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.incomeByCategory')}
            </ThemedText>
            {summary.incomes.map((categorySummary) => (
              <CategoryRow key={categorySummary.categoryId} summary={categorySummary} />
            ))}
          </Entrance>
        );
      case 'savingsByCategory':
        if (summary.savings.length === 0) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.savingsByCategory')}
            </ThemedText>
            {summary.savings.map((categorySummary) => (
              <CategoryRow key={categorySummary.categoryId} summary={categorySummary} />
            ))}
          </Entrance>
        );
      case 'accumulated':
        if (analyticsLocked) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex}>
            <TotalCard
              labelKey="accumulated"
              amountCents={accumulatedCents}
              subtitle={t('dashboard.accumulated.subtitle', {
                month: formatMonthKey(monthKey, i18n.language),
              })}
            />
          </Entrance>
        );
      case 'monthGallery':
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.monthlySummary')}
            </ThemedText>
            <MonthGallery
              series={series}
              accumulated={analyticsLocked ? undefined : accumulated}
              selected={monthKey}
              onSelect={setMonthKey}
            />
          </Entrance>
        );
      case 'expenseShare':
        if (shares.length === 0) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.expenseShare')}
            </ThemedText>
            <ExpenseShareChart shares={shares} />
          </Entrance>
        );
      case 'monthlyCheck':
        if (checkLocked) {
          return null;
        }
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.monthlyCheck')}
            </ThemedText>
            <MonthlyCheck
              key={summary.monthKey}
              summary={summary}
              close={monthClose}
              closable={isClosable}
              onCloseMonth={closeMonth}
              reminderEnabled={settings.closeReminder}
              onEnableReminder={enableReminder}
              staleDebtCount={staleDebtCount}
            />
          </Entrance>
        );
      case 'charts':
        return (
          <Entrance key={id} index={entranceIndex} style={styles.section}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {t('dashboard.sections.charts')}
            </ThemedText>
            {!isEmptyMonth && (
              <View style={styles.section}>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('dashboard.charts.waterfallTitle')}
                </ThemedText>
                <WaterfallChart waterfall={waterfall} />
              </View>
            )}
            <View style={styles.section}>
              <ThemedText type="small" themeColor="textSecondary">
                {t('dashboard.charts.monthlyTitle')}
              </ThemedText>
              <ColumnsChart series={series} />
            </View>
          </Entrance>
        );
      default:
        return null;
    }
  };

  const monthBody: ReactNode[] = [];
  let entranceIndex = 2;
  let softInvitePlaced = false;
  for (const id of layoutSections) {
    // Soft invite sits before the deep-dive charts (or at the end if charts are off).
    if (showSoftInvite && !softInvitePlaced && id === 'charts') {
      monthBody.push(
        <Entrance key="soft-pro-invite" index={entranceIndex}>
          <SoftProInvite />
        </Entrance>,
      );
      entranceIndex += 1;
      softInvitePlaced = true;
    }
    const node = renderSection(id, entranceIndex);
    if (node != null) {
      monthBody.push(node);
      entranceIndex += 1;
    }
    if (id === 'remaining' && isEmptyMonth) {
      monthBody.push(
        <View key="empty-month" style={styles.empty}>
          <ThemedText type="smallBold" style={styles.centered}>
            {t('dashboard.empty.title')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
            {t('dashboard.empty.body')}
          </ThemedText>
        </View>,
      );
    }
  }
  if (showSoftInvite && !softInvitePlaced) {
    monthBody.push(
      <Entrance key="soft-pro-invite" index={entranceIndex}>
        <SoftProInvite />
      </Entrance>,
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled">
          <Entrance index={0} style={styles.header}>
            <View style={styles.titleRow}>
              <ThemedText
                type="subtitle"
                style={styles.title}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}>
                {t('dashboard.title')}
              </ThemedText>
              <LayoutGearButton onPress={() => setLayoutSheetVisible(true)} />
              <DatePickerButton dateISO={dateISO} onSelect={setDateISO} />
            </View>
            <MonthSelector months={months} selected={monthKey} onSelect={setMonthKey} />
            <PeriodSelector
              selected={granularity}
              onSelect={(next) => {
                // Day/Week views are Pro; Month stays free. Locked users get
                // the paywall instead of switching.
                if (next !== 'month' && analyticsLocked) {
                  openPaywall();
                } else {
                  setGranularity(next);
                }
              }}
            />
            {!isMonthView && (
              <ThemedText type="small" themeColor="textSecondary">
                {periodCaption}
              </ThemedText>
            )}
          </Entrance>

          {!isMonthView && (
            <>
              <Entrance index={1}>
                <TotalCard labelKey="spent" amountCents={period.expenseCents} hero />
              </Entrance>
              <Entrance index={2}>
                <TotalsStrip
                  items={[
                    { labelKey: 'income', amountCents: period.incomeCents },
                    { labelKey: 'savings', amountCents: period.savingsCents },
                  ]}
                />
              </Entrance>

              {period.movementCount === 0 && (
                <View style={styles.empty}>
                  <ThemedText type="smallBold" style={styles.centered}>
                    {t('dashboard.empty.periodTitle')}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                    {t('dashboard.empty.periodBody')}
                  </ThemedText>
                </View>
              )}

              {period.expenses.length > 0 && (
                <Entrance index={3} style={styles.section}>
                  <ThemedText type="smallBold" themeColor="textSecondary">
                    {t('dashboard.sections.expenseByCategory')}
                  </ThemedText>
                  {period.expenses.map((categorySummary) => (
                    <CategoryRow key={categorySummary.categoryId} summary={categorySummary} />
                  ))}
                </Entrance>
              )}
            </>
          )}

          {isMonthView && (
            <>
              {pendingCloseKey != null && (
                <Entrance index={1}>
                  <PendingCloseBanner monthKey={pendingCloseKey} onPress={setMonthKey} />
                </Entrance>
              )}

              {monthBody}
            </>
          )}
        </ScrollView>
        <AutoBudgetSheet
          visible={autoSheetVisible}
          onClose={() => setAutoSheetVisible(false)}
          plan={autoPlan}
          selectedIds={autoCategoryIds}
          onChange={setAutoCategoryIds}
        />
        <DashboardLayoutSheet
          visible={layoutSheetVisible}
          onClose={() => setLayoutSheetVisible(false)}
          layout={settings.dashboardLayout}
          onChange={setDashboardLayout}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: {
    gap: Spacing.two,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  sectionStack: {
    gap: Spacing.two,
  },
  empty: {
    gap: Spacing.one,
    paddingVertical: Spacing.four,
  },
  centered: {
    textAlign: 'center',
  },
  section: {
    gap: Spacing.two,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sectionTitle: {
    flex: 1,
  },
  autoButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  subheading: {
    marginTop: Spacing.one,
  },
});
