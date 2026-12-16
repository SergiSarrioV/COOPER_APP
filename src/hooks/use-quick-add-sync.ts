/**
 * Keeps the native quick-add App Intent in sync with the app, in both
 * directions:
 *
 * - PUBLISH: writes the (localized) catalog of offered categories + currency
 *   into the App Group so the out-of-process Intent can build its menu. Runs
 *   on ready and whenever the currency or language changes (deps of the
 *   effect), like the widget sync.
 * - DRAIN: on every foreground, reads the queue the Intent has been filling
 *   while the app was away and imports each captured movement into the
 *   Registro. Items are saved first and the queue cleared only after, so a
 *   crash mid-import just re-drains — the derived `qa-<id>` movement id makes
 *   that idempotent.
 *
 * Mounted once in the app shell; renders nothing. iOS-only (the App Group and
 * App Intent don't exist elsewhere).
 */

import { useCallback, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform } from 'react-native';

import { minorUnitFactor } from '@/core/currency';
import { buildQuickAddCatalog, queueItemToMovement } from '@/core/quick-add';
import { saveMovement } from '@/data/finance-repository';
import {
  clearQuickAddQueue,
  publishQuickAddCatalog,
  readQuickAddQueue,
} from '@/data/quick-add-repository';
import { useSettings } from '@/hooks/use-settings';

export function useQuickAddSync(): void {
  const { settings, ready } = useSettings();
  const { t, i18n } = useTranslation();
  // Guards against overlapping drains (e.g. two quick foreground events):
  // `saveMovement` is a read-modify-write on the log, so a second drain must
  // not run over the first.
  const draining = useRef(false);

  const publishCatalog = useCallback(() => {
    const currency = settings.currency;
    const catalog = buildQuickAddCatalog({
      currencyCode: currency,
      minorUnitFactor: minorUnitFactor(currency),
      typeLabel: (type) => t(`registro.type.${type}`),
      categoryLabel: (categoryId) => t(`finance.categories.${categoryId}`),
    });
    return publishQuickAddCatalog(catalog);
  }, [settings.currency, t]);

  const drain = useCallback(async () => {
    if (draining.current) {
      return;
    }
    draining.current = true;
    try {
      const items = await readQuickAddQueue();
      if (items.length === 0) {
        return;
      }
      // Save every item BEFORE clearing, so a failure leaves the queue intact
      // to retry (idempotent by the derived id).
      for (const item of items) {
        await saveMovement(queueItemToMovement(item));
      }
      await clearQuickAddQueue();
    } finally {
      draining.current = false;
    }
  }, []);

  useEffect(() => {
    if (!ready || Platform.OS !== 'ios') {
      return;
    }
    void publishCatalog();
    void drain();
    const subscription = AppState.addEventListener('change', (state) => {
      // Coming back to the foreground is the only moment the Intent could
      // have queued something while we were away.
      if (state === 'active') {
        void drain();
      }
    });
    return () => subscription.remove();
    // i18n included so a language switch republishes the catalog.
  }, [ready, publishCatalog, drain, i18n.language]);
}
