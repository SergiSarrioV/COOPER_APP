import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Outer diameter; the visible accent circle is this minus the ring. */
const FAB_SIZE = 60;
/** Background-colored ring that separates the circle from the tab bar
 * (depth via surface steps — MASTER allows no shadows). */
const RING_WIDTH = 4;

/**
 * App-shell chrome (mounted once in the root layout): the quick-add button
 * docked on the tab bar — centered, straddling its top edge. Native iOS tabs
 * accept no custom children, so it floats above them. Tapping opens the
 * Registro tab with the new-movement form already open (`add` param).
 */
export function AddMovementFab() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { bottom: insets.bottom + BottomTabInset - FAB_SIZE / 2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('registro.add')}
        onPress={() =>
          // Fresh nonce per tap so the Registro screen opens the form even
          // if a previous `add` param is still in the route. The empty prefill
          // params clear any left over from a quick-add deep link, so this
          // button always opens a BLANK form.
          router.navigate({
            pathname: '/registro',
            params: { add: String(Date.now()), type: '', cat: '', amount: '', concept: '' },
          })
        }
        style={({ pressed }) => [
          styles.fab,
          { backgroundColor: theme.accent, borderColor: theme.background },
          pressed && styles.pressed,
        ]}>
        <SymbolView name="plus" size={26} tintColor={theme.onAccent} weight="bold" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1,
  },
  fab: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: Radius.pill,
    borderWidth: RING_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    // Keep the plus optically centered despite the ring.
    padding: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
