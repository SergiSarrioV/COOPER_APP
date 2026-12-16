import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, StyleSheet, Switch, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import DraggableFlatList, {
  ScaleDecorator,
  type RenderItemParams,
} from 'react-native-draggable-flatlist';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  DEFAULT_DASHBOARD_LAYOUT,
  normalizeDashboardLayout,
  toggleDashboardSectionHidden,
  type DashboardLayout,
  type DashboardSectionId,
} from '@/core/finance';
import { useTheme } from '@/hooks/use-theme';

export type DashboardLayoutSheetProps = {
  visible: boolean;
  onClose: () => void;
  layout: DashboardLayout;
  onChange: (layout: DashboardLayout) => Promise<void>;
};

type RowItem = { id: DashboardSectionId };

/**
 * Free Panel customizer: show/hide + drag-to-reorder. `remaining` stays pinned
 * at the top (not draggable) — the hero is not a widget.
 */
export function DashboardLayoutSheet({
  visible,
  onClose,
  layout,
  onChange,
}: DashboardLayoutSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [dragging, setDragging] = useState(false);
  const hidden = new Set(layout.hidden);

  const movableData: RowItem[] = useMemo(
    () => layout.order.filter((id) => id !== 'remaining').map((id) => ({ id })),
    [layout.order],
  );

  const onDragEnd = useCallback(
    ({ data }: { data: RowItem[] }) => {
      setDragging(false);
      void onChange(
        normalizeDashboardLayout({
          order: ['remaining', ...data.map((row) => row.id)],
          hidden: layout.hidden,
        }),
      );
    },
    [layout.hidden, onChange],
  );

  const renderItem = useCallback(
    ({ item, drag, isActive, getIndex }: RenderItemParams<RowItem>) => {
      const label = t(`dashboard.layout.sections.${item.id}`);
      const index = getIndex() ?? 0;
      return (
        <ScaleDecorator>
          <View
            style={[
              styles.row,
              isActive && { backgroundColor: theme.backgroundSelected },
              index > 0 && styles.rowDivider,
              { borderTopColor: theme.backgroundSelected },
            ]}>
            <Pressable
              onLongPress={drag}
              delayLongPress={120}
              disabled={dragging && !isActive}
              accessibilityRole="button"
              accessibilityLabel={t('dashboard.layout.a11y.drag', { section: label })}
              accessibilityHint={t('dashboard.layout.a11y.dragHint')}
              style={({ pressed }) => [
                styles.handle,
                { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                ⠿
              </ThemedText>
            </Pressable>
            <View style={styles.rowText}>
              <ThemedText type="smallBold" numberOfLines={1}>
                {label}
              </ThemedText>
            </View>
            <Switch
              value={!hidden.has(item.id)}
              onValueChange={(visibleNow) =>
                void onChange(toggleDashboardSectionHidden(layout, item.id, !visibleNow))
              }
              accessibilityLabel={t('dashboard.layout.a11y.toggle', { section: label })}
            />
          </View>
        </ScaleDecorator>
      );
    },
    [dragging, hidden, layout, onChange, t, theme.backgroundSelected],
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onDismiss={onClose}>
      {visible && (
        // Modal mounts outside the app GH root — drag needs its own root.
        <GestureHandlerRootView style={styles.flex}>
          <ThemedView style={styles.container}>
            <SafeAreaView style={styles.safeArea} edges={['bottom']}>
              <View style={styles.scrollContent}>
                <View style={styles.header}>
                  <ThemedText
                    type="subtitle"
                    style={styles.title}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}>
                    {t('dashboard.layout.title')}
                  </ThemedText>
                  <Pressable
                    onPress={onClose}
                    accessibilityRole="button"
                    style={({ pressed }) => pressed && styles.pressed}>
                    <ThemedText type="linkPrimary">{t('dashboard.layout.done')}</ThemedText>
                  </Pressable>
                </View>

                <ThemedText type="small" themeColor="textSecondary">
                  {t('dashboard.layout.intro')}
                </ThemedText>

                <ThemedView type="backgroundElement" style={styles.card}>
                  <View style={styles.row}>
                    <View style={[styles.handlePlaceholder, { backgroundColor: theme.backgroundSelected }]}>
                      <ThemedText type="smallBold" themeColor="textSecondary">
                        —
                      </ThemedText>
                    </View>
                    <View style={styles.rowText}>
                      <ThemedText type="smallBold" numberOfLines={1}>
                        {t('dashboard.layout.sections.remaining')}
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        {t('dashboard.layout.remainingLocked')}
                      </ThemedText>
                    </View>
                    <Switch
                      value
                      disabled
                      accessibilityLabel={t('dashboard.layout.a11y.toggle', {
                        section: t('dashboard.layout.sections.remaining'),
                      })}
                    />
                  </View>

                  <DraggableFlatList
                    data={movableData}
                    keyExtractor={(item) => item.id}
                    onDragBegin={() => setDragging(true)}
                    onDragEnd={onDragEnd}
                    onRelease={() => setDragging(false)}
                    renderItem={renderItem}
                    containerStyle={styles.list}
                    activationDistance={8}
                    scrollEnabled={!dragging}
                  />
                </ThemedView>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('dashboard.layout.reset')}
                  onPress={() => void onChange(DEFAULT_DASHBOARD_LAYOUT)}
                  style={({ pressed }) => [
                    styles.resetButton,
                    { borderColor: theme.backgroundSelected },
                    pressed && styles.pressed,
                  ]}>
                  <ThemedText type="smallBold">{t('dashboard.layout.reset')}</ThemedText>
                </Pressable>
              </View>
            </SafeAreaView>
          </ThemedView>
        </GestureHandlerRootView>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    maxWidth: MaxContentWidth,
  },
  scrollContent: {
    flex: 1,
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
    flexShrink: 1,
    minWidth: 0,
  },
  card: {
    flexGrow: 0,
    flexShrink: 1,
    padding: Spacing.three,
    borderRadius: Radius.card,
    overflow: 'hidden',
  },
  list: {
    flexGrow: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 52,
    paddingVertical: Spacing.one,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  handle: {
    width: 36,
    height: 36,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handlePlaceholder: {
    width: 36,
    height: 36,
    borderRadius: Radius.control,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.45,
  },
  rowText: {
    flex: 1,
    flexShrink: 1,
    gap: Spacing.half,
    minWidth: 0,
  },
  resetButton: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.control,
  },
  pressed: {
    opacity: 0.7,
  },
});
