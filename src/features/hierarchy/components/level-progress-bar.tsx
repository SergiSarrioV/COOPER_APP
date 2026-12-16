import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AccentOverlay, Motion, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type LevelProgressBarProps = ViewProps & {
  /** Completion ratio in [0, 1]. */
  progress: number;
  /** Translated level name, used in the accessibility label. */
  levelName: string;
  /**
   * True when the bar is rendered ON an accent surface (the current level
   * card): `onAccent` fill over a dark overlay track instead of the default
   * `accent` fill over `backgroundSelected`.
   */
  onAccentSurface?: boolean;
};

export function LevelProgressBar({
  progress,
  levelName,
  onAccentSurface = false,
  style,
  ...rest
}: LevelProgressBarProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  const clamped = Math.min(1, Math.max(0, progress));
  const percent = Math.round(clamped * 100);

  // Springs from 0 on mount and to the new value on data changes; skipped
  // (jumps straight to the value) under system reduced motion.
  const fillPercent = useSharedValue(0);
  useEffect(() => {
    fillPercent.value = withSpring(percent, {
      ...Motion.spring,
      reduceMotion: ReduceMotion.System,
    });
  }, [percent, fillPercent]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fillPercent.value}%` }));

  const trackColor = onAccentSurface ? AccentOverlay.track : theme.backgroundSelected;
  const fillColor = onAccentSurface ? theme.onAccent : theme.accent;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={t('hierarchy.a11y.levelProgress', { name: levelName, percent })}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: trackColor }, style]}
      {...rest}>
      <Animated.View style={[styles.fill, { backgroundColor: fillColor }, fillStyle]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignSelf: 'stretch',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.pill,
  },
});
