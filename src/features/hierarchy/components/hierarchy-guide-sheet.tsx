import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';

/** The guide's chapters, in reading order. */
export const GUIDE_SECTIONS = ['levels', 'data', 'debts', 'goals', 'close'] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

export type HierarchyGuideSheetProps = {
  visible: boolean;
  onClose: () => void;
  /** Chapter to open on (the section "i" buttons); null starts at the top. */
  initialSection?: GuideSection | null;
};

/**
 * The Escalera's manual: what each level means and how its tools work
 * (automatic values, debts, goals, the monthly close). One native sheet,
 * re-consultable from the header's "?" and deep-linked from each section's
 * "i" — the content is plain i18n text, no numbers computed here.
 */
export function HierarchyGuideSheet({ visible, onClose, initialSection }: HierarchyGuideSheetProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<ScrollView>(null);

  // The sheet's content mounts fresh on every open, so each section's
  // onLayout fires again — the deep link scrolls there without animation
  // (the user asked for that chapter; sliding past the others is noise).
  const handleSectionLayout = (section: GuideSection) => (event: LayoutChangeEvent) => {
    if (section === initialSection) {
      scrollRef.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: false });
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onDismiss={onClose}>
      {visible && (
        <ThemedView style={styles.container}>
          <SafeAreaView style={styles.safeArea} edges={['bottom']}>
            <ScrollView
              ref={scrollRef}
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}>
              <View style={styles.header}>
                <ThemedText type="subtitle" style={styles.title}>
                  {t('hierarchy.guide.title')}
                </ThemedText>
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  style={({ pressed }) => pressed && styles.pressed}>
                  <ThemedText type="linkPrimary">{t('hierarchy.guide.done')}</ThemedText>
                </Pressable>
              </View>

              <ThemedText type="small" themeColor="textSecondary">
                {t('hierarchy.guide.intro')}
              </ThemedText>

              {GUIDE_SECTIONS.map((section) => (
                <View
                  key={section}
                  style={styles.section}
                  onLayout={handleSectionLayout(section)}
                  accessible
                  accessibilityLabel={`${t(`hierarchy.guide.${section}.title`)}. ${t(
                    `hierarchy.guide.${section}.body`,
                  )}`}>
                  <ThemedText type="smallBold">
                    {t(`hierarchy.guide.${section}.title`)}
                  </ThemedText>
                  <ThemedView type="backgroundElement" style={styles.card}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t(`hierarchy.guide.${section}.body`)}
                    </ThemedText>
                  </ThemedView>
                </View>
              ))}
            </ScrollView>
          </SafeAreaView>
        </ThemedView>
      )}
    </Modal>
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
    paddingVertical: Spacing.four,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
  },
  section: {
    gap: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
  },
  pressed: {
    opacity: 0.7,
  },
});
