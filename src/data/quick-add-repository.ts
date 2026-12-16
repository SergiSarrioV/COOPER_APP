/**
 * Bridge to the native quick-add App Intent (Control Center / Siri /
 * Shortcuts), over the shared App Group — the mirror image of the widget
 * bridge:
 *
 * - the app WRITES the catalog (offered categories + currency, localized) so
 *   the out-of-process Intent can build its menus;
 * - the Intent WRITES captured movements into a queue;
 * - the app READS and CLEARS that queue on foreground, importing them into
 *   the Registro (see `use-quick-add-sync`).
 *
 * Like `widget-repository`, `@bacons/apple-targets` only has a native side in
 * real iOS builds: in Expo Go, on Android and on web the dynamic import
 * resolves to a no-op, so publishing does nothing and draining yields [].
 */

import { parseQuickAddQueue, type QuickAddCatalog, type QuickAddQueueItem } from '@/core/quick-add';
import { WIDGET_APP_GROUP } from '@/data/widget-repository';

/** Key the App Intent reads to build its category menu. */
export const QUICK_ADD_CATALOG_KEY = 'cooper.quickAdd.catalog.v1';

/** Key the App Intent appends captured movements to. */
export const QUICK_ADD_QUEUE_KEY = 'cooper.quickAdd.queue.v1';

/** Publishes the (localized) catalog for the App Intent's menus. */
export async function publishQuickAddCatalog(catalog: QuickAddCatalog): Promise<void> {
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    new ExtensionStorage(WIDGET_APP_GROUP).set(QUICK_ADD_CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    // No App Group runtime on this platform: nothing to publish.
  }
}

/**
 * Reads the pending queue WITHOUT clearing it. The caller clears only after
 * every item is safely saved, so a crash mid-import just re-drains (the
 * derived `qa-<id>` movement id makes re-imports idempotent).
 */
export async function readQuickAddQueue(): Promise<QuickAddQueueItem[]> {
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    return parseQuickAddQueue(new ExtensionStorage(WIDGET_APP_GROUP).get(QUICK_ADD_QUEUE_KEY));
  } catch {
    return [];
  }
}

/** Empties the queue once its items have been imported. */
export async function clearQuickAddQueue(): Promise<void> {
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    new ExtensionStorage(WIDGET_APP_GROUP).remove(QUICK_ADD_QUEUE_KEY);
  } catch {
    // Nothing to clear off-device.
  }
}
