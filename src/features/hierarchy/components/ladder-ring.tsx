import { useTranslation } from 'react-i18next';
import { StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import {
  ladderRingPercent,
  ladderRingSegments,
  LEVEL_IDS,
  type HierarchyEvaluation,
  type RingSegment,
} from '@/core/hierarchy';
import { useTheme } from '@/hooks/use-theme';

export type LadderRingProps = ViewProps & {
  /** The evaluated hierarchy the ring narrates. */
  evaluation: HierarchyEvaluation;
  /** 1-based index of the current level, for the center and a11y summary. */
  currentIndex: number;
  /** Translated name of the current level, for the center caption. */
  currentName: string;
};

const SIZE = 240;
const STROKE_WIDTH = 26;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
/** Visual breathing room between segments, in degrees of arc. */
const GAP_DEGREES = 4;

function pointAt(fraction: number): { x: number; y: number } {
  // Fraction 0 points at 12 o'clock; the ring grows clockwise.
  const angle = (fraction * 360 - 90) * (Math.PI / 180);
  return {
    x: SIZE / 2 + RADIUS * Math.cos(angle),
    y: SIZE / 2 + RADIUS * Math.sin(angle),
  };
}

function arcPath(fromFraction: number, toFraction: number): string {
  const from = pointAt(fromFraction);
  const to = pointAt(toFraction);
  const largeArc = toFraction - fromFraction > 0.5 ? 1 : 0;
  return `M ${from.x} ${from.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${to.x} ${to.y}`;
}

/** Segment bounds after carving the inter-segment gap, in turn fractions. */
function drawnBounds(segment: RingSegment): { drawStart: number; drawEnd: number } {
  const inset = GAP_DEGREES / 360 / 2;
  return { drawStart: segment.start + inset, drawEnd: segment.end - inset };
}

/**
 * The screen's signature visual: the five methodology levels as segments of
 * one ring — the full circle is the whole path. Completed segments are
 * soft-accent tints, the current segment fills with accent to its measured
 * progress (or whole, as a "you are here" pin, when the level has no
 * measurable ratio — see core/hierarchy/ring.ts), locked segments stay
 * neutral tracks. Center: the current level's percent, or its step position
 * when no honest percent exists. Decorative for screen readers — a single
 * summary label describes the whole ring.
 */
export function LadderRing({ evaluation, currentIndex, currentName, style, ...rest }: LadderRingProps) {
  const theme = useTheme();
  const { t } = useTranslation();

  const segments = ladderRingSegments(evaluation);
  const percent = ladderRingPercent(evaluation);

  // "total" and not i18next's reserved "count": the step label must never
  // trigger plural-suffix resolution.
  const total = LEVEL_IDS.length;
  const centerValue =
    percent != null
      ? t('hierarchy.ring.percent', { percent })
      : t('hierarchy.ring.step', { index: currentIndex, total });
  const a11yLabel =
    percent != null
      ? t('hierarchy.a11y.ringProgress', { index: currentIndex, name: currentName, percent, total })
      : t('hierarchy.a11y.ring', { index: currentIndex, name: currentName, total });

  return (
    <View
      accessible
      accessibilityLabel={a11yLabel}
      // Only a real measurement earns the progressbar role — an indeterminate
      // pin must not read as "0 percent".
      {...(percent != null && {
        accessibilityRole: 'progressbar' as const,
        accessibilityValue: { min: 0, max: 100, now: percent },
      })}
      style={[styles.container, style]}
      {...rest}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        {segments.map((segment) => {
          const { drawStart, drawEnd } = drawnBounds(segment);
          const isCurrent = segment.state === 'current';
          // The accent current segment is a sanctioned page override — the
          // "you are here" pin of the hero right below (design-system/pages/escalera.md).
          const baseColor =
            segment.state === 'completed'
              ? theme.accentSoft
              : isCurrent && segment.indeterminate
                ? theme.accent
                : theme.backgroundSelected;
          // Measured progress paints over the track, mapped onto the drawn arc.
          const span = segment.end - segment.start;
          const filled = (segment.fillEnd - segment.start) / span;
          const fillDrawEnd = drawStart + filled * (drawEnd - drawStart);
          const showFill = isCurrent && !segment.indeterminate && filled > 0;
          return (
            <G key={segment.id}>
              <Path
                d={arcPath(drawStart, drawEnd)}
                stroke={baseColor}
                strokeWidth={STROKE_WIDTH}
                fill="none"
              />
              {showFill && (
                <Path
                  d={arcPath(drawStart, fillDrawEnd)}
                  stroke={theme.accent}
                  strokeWidth={STROKE_WIDTH}
                  fill="none"
                />
              )}
            </G>
          );
        })}
      </Svg>
      <View style={styles.center}>
        <ThemedText type="display" numberOfLines={1} adjustsFontSizeToFit>
          {centerValue}
        </ThemedText>
        <ThemedText
          type="smallBold"
          themeColor="textSecondary"
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={styles.caption}>
          {currentName}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    // Keep the text inside the ring's hole.
    paddingHorizontal: STROKE_WIDTH + Spacing.four,
  },
  caption: {
    maxWidth: '100%',
    textAlign: 'center',
  },
});
