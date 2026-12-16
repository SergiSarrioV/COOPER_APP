/**
 * Bridge to the iOS home-screen widget (WidgetKit extension).
 *
 * Writes the pre-built widget summary as a JSON string into the shared App
 * Group store (a UserDefaults suite) and asks WidgetKit to re-render. The
 * extension only READS that JSON — it never touches the main SQLite store.
 *
 * `@bacons/apple-targets` only has a native side in native iOS builds: in
 * Expo Go, on Android and on web the dynamic import either fails or resolves
 * to a no-op module, so publishing silently does nothing — the widget simply
 * doesn't exist on those platforms.
 */

import type { WidgetSummary } from '@/core/widget';

/** Must match `ios.entitlements` in app.json AND targets/widget's config. */
export const WIDGET_APP_GROUP = 'group.com.sergisarrio.cooper';

/** Key inside the App Group store; the Swift timeline provider reads it. */
export const WIDGET_SUMMARY_KEY = 'cooper.widget.summary.v1';

export async function publishWidgetSummary(summary: WidgetSummary): Promise<void> {
  try {
    const { ExtensionStorage } = await import('@bacons/apple-targets');
    const storage = new ExtensionStorage(WIDGET_APP_GROUP);
    storage.set(WIDGET_SUMMARY_KEY, JSON.stringify(summary));
    ExtensionStorage.reloadWidget();
  } catch {
    // No widget runtime on this platform: nothing to update.
  }
}
