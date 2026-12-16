/**
 * Quick-add deep link parsing — pure TypeScript, no React.
 *
 * A `cooper://registro?...` link (from an iOS Shortcut today, the App Intent
 * in a later phase) prefills the new-movement form. This turns the raw URL
 * query params into a validated prefill: unknown/invalid values are dropped,
 * never throwing, so a malformed link just opens a blanker form instead of
 * failing.
 *
 * The amount is passed through as TEXT, not parsed to cents here: the form
 * already validates it on save via `parseAmountToCents`, so a bad amount
 * shows the normal field error instead of being silently discarded.
 */

import { CATEGORIES, isKnownCategory, type MovementType } from '@/core/finance';

/** Raw query params as expo-router delivers them (values may repeat). */
export interface QuickAddParamsInput {
  type?: string | string[];
  cat?: string | string[];
  amount?: string | string[];
  concept?: string | string[];
}

export interface QuickAddPrefill {
  /** Resolved movement type, or null to let the form default to expense. */
  type: MovementType | null;
  /** A category id valid for `type`, or null. */
  categoryId: string | null;
  /** Raw amount text to seed the amount field, or null. */
  amountText: string | null;
  /** Concept text, or null. */
  concept: string | null;
}

/** Friendly aliases so a Spanish-built Shortcut works too. */
const TYPE_ALIASES: Record<string, MovementType> = {
  expense: 'expense',
  gasto: 'expense',
  income: 'income',
  ingreso: 'income',
  saving: 'saving',
  ahorro: 'saving',
};

/** First non-empty value of a possibly-repeated param, trimmed. */
function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed != null && trimmed !== '' ? trimmed : undefined;
}

/** The type a category belongs to, or null if it isn't in the catalog. */
function categoryType(categoryId: string): MovementType | null {
  return CATEGORIES.find((category) => category.id === categoryId)?.type ?? null;
}

/**
 * Parses `cooper://registro?type=&cat=&amount=&concept=` query params into a
 * form prefill. Returns null when NONE of the four are present, so ordinary
 * navigation and the tab-bar quick-add — which carry no prefill — open a
 * blank form unchanged.
 *
 * Resolution rules (all forgiving, never throwing):
 * - `type`: canonical (`expense|income|saving`) or Spanish alias
 *   (`gasto|ingreso|ahorro`), case-insensitive; unknown → null.
 * - `cat`: kept only if it's a real category of the resolved `type`. When no
 *   `type` was given, the type is INFERRED from the category, so
 *   `cat=alimentacion` alone yields type `expense`. A category that doesn't
 *   match its type (or isn't in the catalog) is dropped.
 * - `amount` / `concept`: passed through as trimmed text.
 */
export function parseQuickAddParams(params: QuickAddParamsInput): QuickAddPrefill | null {
  const rawType = first(params.type)?.toLowerCase();
  const rawCat = first(params.cat);
  const amountText = first(params.amount) ?? null;
  const concept = first(params.concept) ?? null;

  if (rawType == null && rawCat == null && amountText == null && concept == null) {
    return null;
  }

  let type: MovementType | null = rawType != null ? (TYPE_ALIASES[rawType] ?? null) : null;
  let categoryId: string | null = null;

  if (rawCat != null) {
    if (type != null) {
      categoryId = isKnownCategory(rawCat, type) ? rawCat : null;
    } else {
      const inferred = categoryType(rawCat);
      if (inferred != null) {
        type = inferred;
        categoryId = rawCat;
      }
    }
  }

  return { type, categoryId, amountText, concept };
}
