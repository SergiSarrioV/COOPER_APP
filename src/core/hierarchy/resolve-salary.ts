/**
 * One salary, one cascade — the app-wide answer to "what monthly salary do
 * the goals read": typed override → measured profile → the month's own
 * registered nómina.
 *
 * The typed value always wins (*a chosen value never changes on its own*),
 * and the profile's median beats a single month's noise whenever it exists.
 * The registered nómina is the cold-start rescue: a user who logs their
 * salary by hand — no recurring template, no closed month yet — must not
 * see "add your salary" next to a budget card already using it (the
 * auto-budget engine reads the registered nómina first for its per-month
 * plans; this cascade closes the gap for the savings GOALS).
 *
 * Pure TypeScript: no react, react-native, or expo imports. Money is integer cents.
 */

import { registeredSalaryCents, type Movement } from '../finance';
import type { DerivedProfile, SalarySource } from './derived-profile';

/** Where a non-typed salary came from — the UI says so, honestly. */
export type ResolvedSalaryOrigin = SalarySource | 'registered';

export interface ResolvedSalary {
  salaryCents: number | null;
  /** Non-null only when the salary is NOT the typed one: 'closes' /
   * 'recurring' (the measured profile) or 'registered' (the month's own
   * logged nómina). Never a derived number without its origin. */
  origin: ResolvedSalaryOrigin | null;
}

/**
 * Resolves the salary for a month: typed (origin null) → derived profile
 * (its own source) → nómina registered in `monthKey` → nothing (null).
 */
export function resolveSalary(
  manualCents: number | null,
  profile: Pick<DerivedProfile, 'salaryCents' | 'salarySource'>,
  movements: readonly Movement[],
  monthKey: string,
): ResolvedSalary {
  if (manualCents != null && manualCents > 0) {
    return { salaryCents: manualCents, origin: null };
  }
  if (profile.salaryCents != null) {
    return { salaryCents: profile.salaryCents, origin: profile.salarySource };
  }
  const registered = registeredSalaryCents(movements, monthKey);
  if (registered > 0) {
    return { salaryCents: registered, origin: 'registered' };
  }
  return { salaryCents: null, origin: null };
}
