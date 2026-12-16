import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Entrance } from '@/components/entrance';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { savingsAnchorDayISO, type FinancialSnapshot } from '@/core/hierarchy';
import { useCurrency } from '@/hooks/use-currency';
import { usePaywall } from '@/hooks/use-paywall';
import { useTheme } from '@/hooks/use-theme';
import { formatISODate } from '@/utils/dates';
import { formatCentsAsCurrency } from '@/utils/money';

import { CurrentLevelHero } from '../components/current-level-hero';
import { DebtsSection } from '../components/debts-section';
import { FinancialDataForm } from '../components/financial-data-form';
import { GoalsSection } from '../components/goals-section';
import { HierarchyGuideSheet, type GuideSection } from '../components/hierarchy-guide-sheet';
import { HierarchyProLock } from '../components/hierarchy-pro-lock';
import { LadderRing } from '../components/ladder-ring';
import { LevelRow } from '../components/level-row';
import { SavingsGoalCard } from '../components/savings-goal-card';
import { useHierarchy } from '../hooks/use-hierarchy';

export type HierarchyScreenProps = {
  /** Free preview: ring + levels visible; debts/goals/guide/edit locked. */
  locked?: boolean;
};

export function HierarchyScreen({ locked = false }: HierarchyScreenProps) {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { currency } = useCurrency();
  const { open: openPaywall } = usePaywall();
  const {
    snapshot,
    evaluation,
    ledgerDeltaCents,
    debts,
    paidSinceUpdateByDebt,
    goals,
    savingsPoolCents,
    profile,
    resolvedSalaryCents,
    resolvedSalaryOrigin,
    loading,
    save,
    saveDebt,
    removeDebt,
    saveGoal,
    removeGoal,
  } = useHierarchy();
  const [formVisible, setFormVisible] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [guideVisible, setGuideVisible] = useState(false);
  const [guideSection, setGuideSection] = useState<GuideSection | null>(null);

  if (loading) {
    return <ThemedView style={styles.container} />;
  }

  const openGuide = (section: GuideSection | null = null) => {
    if (locked) {
      openPaywall();
      return;
    }
    setGuideSection(section);
    setGuideVisible(true);
  };

  // Section header with its "i": deep-links the guide to that chapter.
  const sectionHeader = (labelKey: string, section: GuideSection) => (
    <View style={styles.sectionHeader}>
      <ThemedText type="smallBold" themeColor="textSecondary" style={styles.sectionTitle}>
        {t(labelKey)}
      </ThemedText>
      <Pressable
        onPress={() => openGuide(section)}
        accessibilityRole="button"
        accessibilityLabel={t('hierarchy.guide.a11ySection', {
          section: t(`hierarchy.guide.${section}.title`),
        })}
        hitSlop={12}
        style={({ pressed }) => pressed && styles.pressed}>
        <ThemedText type="small" themeColor="accentText">
          ⓘ
        </ThemedText>
      </Pressable>
    </View>
  );

  const handleSave = async (next: FinancialSnapshot) => {
    try {
      await save(next);
      setSaveFailed(false);
      setFormVisible(false);
    } catch {
      // Keep the form open so no typed data is lost.
      setSaveFailed(true);
      AccessibilityInfo.announceForAccessibility(t('hierarchy.form.errors.saveFailed'));
    }
  };

  const openForm = () => {
    if (locked) {
      openPaywall();
      return;
    }
    setSaveFailed(false);
    setFormVisible(true);
  };

  const closeForm = () => {
    setSaveFailed(false);
    setFormVisible(false);
  };

  const saveError = saveFailed ? (
    <ThemedText type="small" themeColor="danger" style={styles.centered}>
      {t('hierarchy.form.errors.saveFailed')}
    </ThemedText>
  ) : null;

  const currentLevel = evaluation?.levels.find((level) => level.id === evaluation.currentLevelId);
  // The goals share the pot with the safety base until level 3 is done.
  const emergencyIncomplete =
    evaluation?.levels.find((level) => level.id === 'emergencyFund')?.state !== 'completed';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled">
          {snapshot == null || evaluation == null ? (
            <Entrance style={styles.emptyState}>
              <ThemedText type="subtitle" style={styles.centered}>
                {t('hierarchy.empty.title')}
              </ThemedText>
              <ThemedText themeColor="textSecondary" style={styles.centered}>
                {t('hierarchy.empty.body')}
              </ThemedText>
              {locked ? (
                <HierarchyProLock title={t('pro.surfaces.ladder.title')} />
              ) : formVisible ? (
                <Entrance style={styles.formWrap}>
                  <FinancialDataForm
                    initialSnapshot={null}
                    profile={profile}
                    onSave={handleSave}
                    onCancel={closeForm}
                  />
                  {saveError}
                </Entrance>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={openForm}
                  style={({ pressed }) => [
                    styles.ctaButton,
                    { backgroundColor: theme.accent },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold" themeColor="onAccent">
                    {t('hierarchy.empty.cta')}
                  </ThemedText>
                </Pressable>
              )}
            </Entrance>
          ) : (
            <>
              <Entrance index={0} style={styles.header}>
                <View style={styles.titleRow}>
                  <ThemedText
                    type="subtitle"
                    style={styles.sectionTitle}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}>
                    {t('hierarchy.title')}
                  </ThemedText>
                  <Pressable
                    onPress={() => openGuide()}
                    accessibilityRole="button"
                    accessibilityLabel={t('hierarchy.guide.open')}
                    hitSlop={8}
                    style={({ pressed }) => [
                      styles.guideButton,
                      { backgroundColor: theme.backgroundElement },
                      pressed && styles.pressed,
                    ]}>
                    <ThemedText type="smallBold" themeColor="accentText">
                      ?
                    </ThemedText>
                  </Pressable>
                </View>
              </Entrance>

              {currentLevel != null && (
                <>
                  <Entrance index={1}>
                    <LadderRing
                      evaluation={evaluation}
                      currentIndex={currentLevel.index}
                      currentName={t(`hierarchy.levels.${currentLevel.id}.name`)}
                    />
                  </Entrance>
                  <Entrance index={2}>
                    <CurrentLevelHero level={currentLevel} />
                  </Entrance>
                </>
              )}

              <Entrance index={3} style={styles.section}>
                {sectionHeader('hierarchy.sections.path', 'levels')}
                {evaluation.levels.map((level) => (
                  <LevelRow key={level.id} level={level} />
                ))}
              </Entrance>

              <Entrance index={4} style={styles.section}>
                {sectionHeader('hierarchy.sections.savingsGoal', 'data')}
                <SavingsGoalCard monthlySalaryCents={resolvedSalaryCents} />
              </Entrance>

              <Entrance index={5} style={styles.section}>
                {sectionHeader('hierarchy.sections.debts', 'debts')}
                {locked ? (
                  <HierarchyProLock title={t('pro.surfaces.ladder.debtsTitle')} />
                ) : (
                  <DebtsSection
                    debts={debts}
                    paidSinceUpdateByDebt={paidSinceUpdateByDebt}
                    onSaveDebt={saveDebt}
                    onRemoveDebt={removeDebt}
                  />
                )}
              </Entrance>

              <Entrance index={6} style={styles.section}>
                {sectionHeader('hierarchy.sections.personalGoals', 'goals')}
                {locked ? (
                  <HierarchyProLock title={t('pro.surfaces.ladder.goalsTitle')} />
                ) : (
                  <GoalsSection
                    goals={goals}
                    savingsPoolCents={savingsPoolCents}
                    emergencyIncomplete={emergencyIncomplete}
                    onSaveGoal={saveGoal}
                    onRemoveGoal={removeGoal}
                  />
                )}
              </Entrance>

              {locked ? (
                <HierarchyProLock title={t('pro.surfaces.ladder.editTitle')} />
              ) : formVisible ? (
                <Entrance style={styles.formWrap}>
                  <FinancialDataForm
                    initialSnapshot={snapshot}
                    profile={profile}
                    onSave={handleSave}
                    onCancel={closeForm}
                  />
                  {saveError}
                </Entrance>
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={openForm}
                  style={({ pressed }) => [
                    styles.editButton,
                    { borderColor: theme.backgroundSelected },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold">{t('hierarchy.form.edit')}</ThemedText>
                </Pressable>
              )}

              <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                {t('hierarchy.form.updatedAt', {
                  date: formatISODate(snapshot.updatedAt.slice(0, 10)),
                })}
              </ThemedText>
              {ledgerDeltaCents !== 0 && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                  {t('hierarchy.form.includesLedger', {
                    amount: formatCentsAsCurrency(ledgerDeltaCents, i18n.language, currency),
                    date: formatISODate(savingsAnchorDayISO(snapshot)),
                  })}
                </ThemedText>
              )}
              {/* Derived figures actually in use (no manual override) say so:
                  never a number without its origin. */}
              {resolvedSalaryOrigin != null && resolvedSalaryCents != null && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                  {resolvedSalaryOrigin === 'recurring'
                    ? t('hierarchy.derived.salaryRecurring', {
                        amount: formatCentsAsCurrency(resolvedSalaryCents, i18n.language, currency),
                      })
                    : resolvedSalaryOrigin === 'registered'
                      ? t('hierarchy.derived.salaryRegistered', {
                          amount: formatCentsAsCurrency(
                            resolvedSalaryCents,
                            i18n.language,
                            currency,
                          ),
                        })
                      : t('hierarchy.derived.salaryCloses', {
                          amount: formatCentsAsCurrency(
                            resolvedSalaryCents,
                            i18n.language,
                            currency,
                          ),
                          count: profile.salaryMonthCount,
                        })}
                </ThemedText>
              )}
              {snapshot.monthlyExpensesCents == null && profile.essentialExpensesCents != null && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                  {t('hierarchy.derived.expensesCloses', {
                    amount: formatCentsAsCurrency(
                      profile.essentialExpensesCents,
                      i18n.language,
                      currency,
                    ),
                    count: profile.essentialMonthCount,
                  })}
                </ThemedText>
              )}
              {snapshot.investsMonthly == null && (
                <ThemedText type="small" themeColor="textSecondary" style={styles.centered}>
                  {profile.investsMonthly == null
                    ? t('hierarchy.derived.investsUnknown')
                    : t(
                        profile.investsMonthly
                          ? 'hierarchy.derived.investsYes'
                          : 'hierarchy.derived.investsNo',
                        { count: profile.investsMonthCount },
                      )}
                </ThemedText>
              )}
            </>
          )}
        </ScrollView>
        <HierarchyGuideSheet
          visible={guideVisible}
          initialSection={guideSection}
          onClose={() => setGuideVisible(false)}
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
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  header: {
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  guideButton: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  section: {
    gap: Spacing.two,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  sectionTitle: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
  },
  emptyState: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.six,
  },
  centered: {
    textAlign: 'center',
  },
  formWrap: {
    gap: Spacing.two,
  },
  ctaButton: {
    alignSelf: 'center',
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    minHeight: 44,
    justifyContent: 'center',
  },
  editButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.control,
    paddingVertical: Spacing.two,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.7,
  },
});
