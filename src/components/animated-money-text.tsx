import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText, type ThemedTextProps } from '@/components/themed-text';
import { Motion } from '@/constants/theme';
import { useCurrency } from '@/hooks/use-currency';
import { formatCentsAsCurrency } from '@/utils/money';

export type AnimatedMoneyTextProps = {
  /** Integer cents — the only money unit in the app. */
  amountCents: number;
  type?: ThemedTextProps['type'];
  themeColor?: ThemedTextProps['themeColor'];
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
};

/**
 * Money amount that counts to its new value and gives a short scale pulse
 * when cents change (income in, expense out, remaining moves). Transform
 * only; spring + reduced-motion follow `Motion` / MASTER § Motion.
 *
 * Screen-reader labels should use the final `amountCents` at the parent —
 * this component is visual feedback, not the a11y source of truth.
 */
export function AnimatedMoneyText({
  amountCents,
  type = 'subtitle',
  themeColor,
  style,
  numberOfLines = 1,
  adjustsFontSizeToFit = true,
  minimumFontScale,
}: AnimatedMoneyTextProps) {
  const { i18n } = useTranslation();
  const { currency } = useCurrency();
  const reducedMotion = useReducedMotion();

  const [displayCents, setDisplayCents] = useState(amountCents);
  const progress = useSharedValue(amountCents);
  const scale = useSharedValue(1);
  const previousCents = useRef(amountCents);

  useEffect(() => {
    const from = previousCents.current;
    previousCents.current = amountCents;

    if (reducedMotion || from === amountCents) {
      progress.value = amountCents;
      setDisplayCents(amountCents);
      return;
    }

    // Seed the spring at the last painted value so the count never jumps.
    progress.value = from;
    progress.value = withSpring(amountCents, {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });

    scale.value = withSequence(
      withTiming(1.045, { duration: 90, reduceMotion: ReduceMotion.System }),
      withSpring(1, { ...Motion.spring, reduceMotion: ReduceMotion.System }),
    );
  }, [amountCents, reducedMotion, progress, scale]);

  useAnimatedReaction(
    () => Math.round(progress.value),
    (current, previous) => {
      if (previous === null || current !== previous) {
        runOnJS(setDisplayCents)(current);
      }
    },
    [amountCents],
  );

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const formatted = formatCentsAsCurrency(displayCents, i18n.language, currency);

  return (
    <Animated.View style={pulseStyle}>
      <ThemedText
        type={type}
        themeColor={themeColor}
        numberOfLines={numberOfLines}
        adjustsFontSizeToFit={adjustsFontSizeToFit}
        minimumFontScale={minimumFontScale}
        style={[styles.amount, style]}>
        {formatted}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  amount: {
    fontVariant: ['tabular-nums'],
  },
});
