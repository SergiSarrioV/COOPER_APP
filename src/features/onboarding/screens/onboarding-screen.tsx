import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, {
  Extrapolation,
  ReduceMotion,
  interpolate,
  interpolateColor,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Entrance } from '@/components/entrance';
import { splashLogoSource } from '@/components/splash-logo';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Motion, Radius, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

const PAGE_KEYS = ['registro', 'budget', 'ladder', 'yours'] as const;
type PageKey = (typeof PAGE_KEYS)[number];

/** Delay between items of a page visual coming alive (ms). */
const VISUAL_STAGGER_MS = 110;

const DATA_SPRING = { ...Motion.spring, reduceMotion: ReduceMotion.System };

export interface OnboardingScreenProps {
  /** Called when the user finishes or skips the intro. */
  onDone: () => void;
  /** Called from the last page's secondary CTA (set up the ladder first). */
  onSetupLadder: () => void;
}

/**
 * First-run intro: four swipeable pages that tell the method (log → budget →
 * ladder → all yours), skippable at any point. A paginated ScrollView is
 * enough — no carousel dependency (design decision in the sprint note).
 *
 * Motion (design-system rhythm, all reduce-motion aware): swipe-driven
 * parallax between visual and text, dots that stretch into the accent pill,
 * and per-page "data fill" animations when a page becomes active.
 */
export function OnboardingScreen({ onDone, onSetupLadder }: OnboardingScreenProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  const onMomentumEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setPage(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const lastPage = page === PAGE_KEYS.length - 1;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          {!lastPage && (
            <Entrance index={3}>
              <Pressable
                accessibilityRole="button"
                onPress={onDone}
                style={({ pressed }) => [styles.skip, pressed && styles.pressed]}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  {t('onboarding.skip')}
                </ThemedText>
              </Pressable>
            </Entrance>
          )}
        </View>

        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onMomentumEnd}
          style={styles.pager}>
          {PAGE_KEYS.map((key, index) => (
            <OnboardingPage
              key={key}
              pageKey={key}
              index={index}
              width={width}
              scrollX={scrollX}
              active={page === index}
            />
          ))}
        </Animated.ScrollView>

        <View style={styles.footer}>
          <View style={styles.dots} accessible={false}>
            {PAGE_KEYS.map((key, index) => (
              <PagerDot
                key={key}
                index={index}
                width={width}
                scrollX={scrollX}
                activeColor={theme.accent}
                baseColor={theme.backgroundSelected}
              />
            ))}
          </View>

          {lastPage ? (
            <Entrance style={styles.ctas}>
              <Pressable
                accessibilityRole="button"
                onPress={onDone}
                style={({ pressed }) => [
                  styles.primaryCta,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold" themeColor="onAccent">
                  {t('onboarding.start')}
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onSetupLadder}
                style={({ pressed }) => [styles.secondaryCta, pressed && styles.pressed]}>
                <ThemedText type="smallBold" themeColor="textSecondary">
                  {t('onboarding.setupLadder')}
                </ThemedText>
              </Pressable>
            </Entrance>
          ) : (
            <Entrance index={4} style={styles.ctas}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  scrollRef.current?.scrollTo({ x: (page + 1) * width, animated: true });
                }}
                style={({ pressed }) => [
                  styles.primaryCta,
                  { backgroundColor: theme.accent },
                  pressed && styles.pressed,
                ]}>
                <ThemedText type="smallBold" themeColor="onAccent">
                  {t('onboarding.next')}
                </ThemedText>
              </Pressable>
            </Entrance>
          )}
        </View>
      </SafeAreaView>
    </ThemedView>
  );
}

interface PageProps {
  pageKey: PageKey;
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  active: boolean;
}

/** One pager page: parallax visual + counter-drifting text. */
function OnboardingPage({ pageKey, index, width, scrollX, active }: PageProps) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();

  // The visual drifts and shrinks faster than the finger; the text follows
  // more subtly. Direct manipulation (tracks the gesture), stilled entirely
  // under reduced motion.
  const visualStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return {};
    }
    const position = scrollX.value / width;
    return {
      transform: [
        {
          translateX: interpolate(
            position,
            [index - 1, index, index + 1],
            [width * 0.3, 0, -width * 0.3],
            Extrapolation.CLAMP,
          ),
        },
        {
          scale: interpolate(
            position,
            [index - 1, index, index + 1],
            [0.8, 1, 0.8],
            Extrapolation.CLAMP,
          ),
        },
      ],
      opacity: interpolate(
        position,
        [index - 0.85, index, index + 0.85],
        [0, 1, 0],
        Extrapolation.CLAMP,
      ),
    };
  });

  const textStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return {};
    }
    const position = scrollX.value / width;
    return {
      transform: [
        {
          translateX: interpolate(
            position,
            [index - 1, index, index + 1],
            [width * 0.12, 0, -width * 0.12],
            Extrapolation.CLAMP,
          ),
        },
      ],
      opacity: interpolate(
        position,
        [index - 0.6, index, index + 0.6],
        [0, 1, 0],
        Extrapolation.CLAMP,
      ),
    };
  });

  return (
    <View style={[styles.page, { width }]}>
      <View style={styles.pageContent}>
        <Animated.View style={[styles.visualSlot, visualStyle]}>
          <PageVisual pageKey={pageKey} active={active} />
        </Animated.View>
        <Animated.View style={[styles.textSlot, textStyle]}>
          <ThemedText type="title" style={styles.pageTitle}>
            {t(`onboarding.pages.${pageKey}.title`)}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.pageBody}>
            {t(`onboarding.pages.${pageKey}.body`)}
          </ThemedText>
        </Animated.View>
      </View>
    </View>
  );
}

/** Dot that stretches into an accent pill as its page approaches. */
function PagerDot({
  index,
  width,
  scrollX,
  activeColor,
  baseColor,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
  activeColor: string;
  baseColor: string;
}) {
  const reduceMotion = useReducedMotion();
  const style = useAnimatedStyle(() => {
    const position = scrollX.value / width;
    if (reduceMotion) {
      const isActive = Math.round(position) === index;
      return {
        width: isActive ? 24 : 8,
        backgroundColor: isActive ? activeColor : baseColor,
      };
    }
    return {
      width: interpolate(position, [index - 1, index, index + 1], [8, 24, 8], Extrapolation.CLAMP),
      backgroundColor: interpolateColor(
        position,
        [index - 1, index, index + 1],
        [baseColor, activeColor, baseColor],
      ),
    };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

/**
 * Decorative page art built from design-system primitives (no illustration
 * assets), coming alive each time its page becomes the active one. Hidden
 * from screen readers — the title/body carry the meaning.
 */
function PageVisual({ pageKey, active }: { pageKey: PageKey; active: boolean }) {
  return (
    <View
      style={styles.visual}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {pageKey === 'registro' && <RegistroVisual active={active} />}
      {pageKey === 'budget' && <BudgetVisual active={active} />}
      {pageKey === 'ladder' && <LadderVisual active={active} />}
      {pageKey === 'yours' && <YoursVisual active={active} />}
    </View>
  );
}

/** Shared value that springs to 1 while the page is active, snaps back to 0 off-screen. */
function useActivation(active: boolean, delayMs: number): SharedValue<number> {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = active
      ? withDelay(delayMs, withSpring(1, DATA_SPRING), ReduceMotion.System)
      : 0; // reset silently off-screen so the replay greets every visit
  }, [active, delayMs, progress]);
  return progress;
}

function RegistroVisual({ active }: { active: boolean }) {
  const theme = useTheme();
  const rows = [
    { amount: '+ 1.200', tone: theme.accent, progress: useActivation(active, 0) },
    { amount: '− 350', tone: theme.backgroundSelected, progress: useActivation(active, VISUAL_STAGGER_MS) },
    { amount: '− 80', tone: theme.backgroundSelected, progress: useActivation(active, VISUAL_STAGGER_MS * 2) },
  ];
  return (
    <View style={styles.visualStack}>
      {rows.map((row, index) => (
        <PopIn key={index} progress={row.progress}>
          <ThemedView type="backgroundElement" style={styles.visualRow}>
            <View style={[styles.visualDot, { backgroundColor: row.tone }]} />
            <View style={[styles.visualLine, { backgroundColor: theme.backgroundSelected }]} />
            <ThemedText type="smallBold" style={styles.tabular}>
              {row.amount}
            </ThemedText>
          </ThemedView>
        </PopIn>
      ))}
    </View>
  );
}

function BudgetVisual({ active }: { active: boolean }) {
  const theme = useTheme();
  const card = useActivation(active, 0);
  const fill = useActivation(active, VISUAL_STAGGER_MS);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 75}%` }));
  return (
    <PopIn progress={card}>
      <ThemedView type="backgroundElement" style={styles.visualCard}>
        <ThemedText type="display" style={styles.tabular}>
          75 %
        </ThemedText>
        <View style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
          <Animated.View style={[styles.trackFill, { backgroundColor: theme.accent }, fillStyle]} />
        </View>
      </ThemedView>
    </PopIn>
  );
}

function LadderVisual({ active }: { active: boolean }) {
  const theme = useTheme();
  const bars = [
    { style: styles.barShort, color: theme.backgroundSelected, progress: useActivation(active, 0) },
    { style: styles.barMid, color: theme.backgroundSelected, progress: useActivation(active, VISUAL_STAGGER_MS) },
    { style: styles.barTall, color: theme.accent, progress: useActivation(active, VISUAL_STAGGER_MS * 2) },
  ];
  return (
    <View style={styles.visualBars}>
      {bars.map((bar, index) => (
        <GrowUp key={index} progress={bar.progress}>
          <View style={[styles.bar, bar.style, { backgroundColor: bar.color }]} />
        </GrowUp>
      ))}
    </View>
  );
}

function YoursVisual({ active }: { active: boolean }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const colorScheme = useColorScheme();
  const logo = useActivation(active, 0);
  const pills = useActivation(active, VISUAL_STAGGER_MS * 2);
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.value,
    transform: [{ scale: 0.6 + logo.value * 0.4 }],
  }));
  return (
    <View style={styles.visualStack}>
      <Animated.View style={logoStyle}>
        <Image style={styles.logo} source={splashLogoSource(colorScheme === 'dark')} />
      </Animated.View>
      <PopIn progress={pills}>
        <View style={styles.pillRow}>
          <View style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">Face ID</ThemedText>
          </View>
          <View style={[styles.pill, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="smallBold">{t('onboarding.pills.backup')}</ThemedText>
          </View>
        </View>
      </PopIn>
    </View>
  );
}

/** Fade + rise driven by an activation progress (0→1). */
function PopIn({ progress, children }: { progress: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 16 }],
  }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Bars growing from their base, driven by an activation progress (0→1). */
function GrowUp({ progress, children }: { progress: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({
    opacity: 0.4 + progress.value * 0.6,
    transform: [{ scaleY: 0.35 + progress.value * 0.65 }],
  }));
  return <Animated.View style={[styles.growFromBase, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    // Above the tab bar and FAB (zIndex 1), below AppLock (900) and the
    // splash-handoff overlay (1000).
    zIndex: 800,
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.four,
  },
  skip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  pager: {
    flex: 1,
  },
  page: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
  },
  visualSlot: {
    alignSelf: 'stretch',
  },
  textSlot: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  pageTitle: {
    textAlign: 'center',
  },
  pageBody: {
    textAlign: 'center',
  },
  visual: {
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  visualStack: {
    gap: Spacing.two,
    alignItems: 'center',
  },
  visualRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: Radius.control,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    width: 260,
  },
  visualDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  visualLine: {
    flex: 1,
    height: 8,
    borderRadius: 4,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  visualCard: {
    borderRadius: Radius.card,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.three,
    width: 260,
  },
  track: {
    alignSelf: 'stretch',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 6,
  },
  visualBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  growFromBase: {
    transformOrigin: 'bottom',
  },
  bar: {
    width: 56,
    borderRadius: 18,
  },
  barShort: {
    height: 72,
  },
  barMid: {
    height: 128,
  },
  barTall: {
    height: 184,
  },
  logo: {
    width: 120,
    height: 120,
  },
  pillRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  pill: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    minHeight: 32,
    justifyContent: 'center',
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.four,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  ctas: {
    alignItems: 'center',
    gap: Spacing.two,
    alignSelf: 'stretch',
  },
  primaryCta: {
    borderRadius: Radius.control,
    minHeight: 48,
    minWidth: 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
  },
  secondaryCta: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
  },
  pressed: {
    opacity: 0.7,
  },
});
