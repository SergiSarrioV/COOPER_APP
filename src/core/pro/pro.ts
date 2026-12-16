/**
 * COOPER Pro — the paid unlock (freemium model).
 *
 * Pure TypeScript: no react, react-native, or expo imports (see
 * docs/ARCHITECTURE.md). This module is the single source of truth for WHAT is
 * Pro; the entitlement STATE (is the user Pro?) lives in the data layer
 * (`entitlement-repository`) and the StoreKit side effects in `data/purchases`.
 *
 * The unlock is a single non-consumable in-app purchase, so today the gating
 * rule is trivial (`locked ⇔ not Pro`). It is centralized here anyway so every
 * surface asks the same question and a future partial unlock (some features
 * free) is a one-line change instead of a scattered edit.
 */

/** App Store Connect product id for the "COOPER Pro" non-consumable. */
export const PRO_PRODUCT_ID = 'com.sergisarrio.cooper.pro';

/**
 * The gated surfaces. Each maps to an upsell teaser (`pro.locked.<feature>`)
 * and one or more screens/sections that render Pro content:
 * - `ladder`      — Escalera actions (debts, goals, guide, edit) + Check mensual;
 *                   free users still see the ring + current level preview
 * - `autoBudget`  — automatic 50/30/20 budgets
 * - `goals`       — personal savings goals
 * - `analytics`   — accumulated balance + Day/Week Dashboard views
 * - `converter`   — currency converter + secondary currency
 * - `largeWidgets`— large + lock-screen widgets (small stays free)
 */
export const PRO_FEATURES = [
  'ladder',
  'autoBudget',
  'goals',
  'analytics',
  'converter',
  'largeWidgets',
] as const;

export type ProFeature = (typeof PRO_FEATURES)[number];

/**
 * Whether a Pro surface must be locked for this entitlement state. The single
 * gating predicate — surfaces call this instead of testing `isPro` inline, so
 * the free/Pro line has exactly one definition.
 */
export function isFeatureLocked(_feature: ProFeature, isPro: boolean): boolean {
  return !isPro;
}
