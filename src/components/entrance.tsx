import { type ViewProps } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';

import { Motion } from '@/constants/theme';

export type EntranceProps = ViewProps & {
  /** Position in the list — staggers the entrance by Motion.staggerMs each. */
  index?: number;
};

/**
 * Staggered fade-and-rise entrance for cards, rows and sections — the app's
 * single entrance idiom (design-system/MASTER.md § Motion). Transform/opacity
 * only, and Reanimated disables it automatically under system reduced motion.
 */
export function Entrance({ index = 0, ...rest }: EntranceProps) {
  return (
    <Animated.View
      entering={FadeInDown.duration(Motion.enterMs).delay(index * Motion.staggerMs)}
      exiting={FadeOut.duration(Motion.exitMs)}
      {...rest}
    />
  );
}
