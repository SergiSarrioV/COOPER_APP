import { StyleSheet } from 'react-native';

import { ThemedView } from '@/components/themed-view';
import { HierarchyScreen } from '@/features/hierarchy';
import { useEntitlement } from '@/hooks/use-entitlement';

/**
 * Escalera tab: free users get a real preview (ring + level); Pro unlocks
 * debts, goals, guide and editing. `ready` gates the render so the preview
 * never flashes before the cached entitlement is read.
 */
export default function HierarchyRoute() {
  const { isPro, ready } = useEntitlement();
  if (!ready) {
    return <ThemedView style={styles.fill} />;
  }
  return <HierarchyScreen locked={!isPro} />;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
});
