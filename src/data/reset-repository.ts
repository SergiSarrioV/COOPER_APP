/**
 * Full data reset ("empezar de cero"). Composes the domain repositories'
 * clear functions the same way backup-repository composes their loaders:
 * every store of user-created financial data is wiped, while device
 * preferences (currency, theme, language, biometric lock, onboarding,
 * secondary currency, close reminder) are deliberately left untouched — a
 * reset must never silently disable an active lock nor throw away the user's
 * chosen currency/theme/language.
 *
 * Out of scope on purpose:
 * - the FX cache (`fx-repository`): a shared network cache, not user data;
 * - the close-reminder notification: tied to a setting we keep;
 * - the home-screen widget: `use-widget-sync` republishes an empty summary on
 *   its own the next time the app leaves the foreground.
 *
 * Not transactional (kv-store has no multi-key transaction), so a failure
 * midway leaves some stores cleared and others intact — never a corrupt log.
 */

import { clearLastBackupAt } from './backup-repository';
import { clearDebtsStore } from './debts-repository';
import { clearFinanceStore } from './finance-repository';
import { clearGoalsStore } from './goals-repository';
import { clearFinancialSnapshot } from './hierarchy-repository';

/** Deletes every store of user-created data; app settings are preserved. */
export async function wipeAllData(): Promise<void> {
  await clearFinanceStore();
  await clearDebtsStore();
  await clearGoalsStore();
  await clearFinancialSnapshot();
  await clearLastBackupAt();
}
