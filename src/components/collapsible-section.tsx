import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type CollapsibleSectionProps = ViewProps & {
  title: string;
  /** Accessibility label when the section can expand. */
  expandLabel: string;
  /** Accessibility label when the section can collapse. */
  collapseLabel: string;
  /** Start expanded. Default false — keeps the Panel short. */
  defaultExpanded?: boolean;
  children: ReactNode;
};

/** Bento header that reveals/hides a block of content. */
export function CollapsibleSection({
  title,
  expandLabel,
  collapseLabel,
  defaultExpanded = false,
  children,
  style,
  ...rest
}: CollapsibleSectionProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <ThemedView style={[styles.container, style]} {...rest}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={expanded ? collapseLabel : expandLabel}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [
          styles.header,
          { backgroundColor: theme.backgroundElement },
          pressed && styles.pressed,
        ]}>
        <ThemedText type="smallBold" style={styles.title}>
          {title}
        </ThemedText>
        <View
          style={[styles.chevronWrap, { backgroundColor: theme.backgroundSelected }]}
          accessibilityElementsHidden>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {expanded ? '⌃' : '⌄'}
          </ThemedText>
        </View>
      </Pressable>
      {expanded ? <View style={styles.body}>{children}</View> : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.card,
  },
  title: {
    flex: 1,
  },
  chevronWrap: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
