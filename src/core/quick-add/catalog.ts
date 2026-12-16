/**
 * Quick-add catalog — the payload the native App Intent reads to build its
 * menus. The Intent runs out-of-process and can't call JS, so the app
 * publishes the offered types and categories (with LOCALIZED labels resolved
 * in JS) into the App Group; Swift decodes it to populate the category menu
 * and to turn a typed amount into integer minor units.
 *
 * Pure TypeScript: labels come from the caller so i18n stays out of core.
 */

import { CATEGORIES, type MovementType } from '@/core/finance';

/** Bump when the payload shape changes; Swift checks the schema. */
export const QUICK_ADD_CATALOG_SCHEMA = 1;

/**
 * Types offered for quick capture. Savings are a deliberate act (they move
 * the Escalera) so they stay in-app; quick-add is for the everyday in/out.
 */
export const QUICK_ADD_TYPES: readonly MovementType[] = ['expense', 'income'];

export interface QuickAddCatalogType {
  id: MovementType;
  label: string;
}

export interface QuickAddCatalogCategory {
  id: string;
  /** Picking a category implies its type — the Intent needs no separate step. */
  type: MovementType;
  label: string;
}

export interface QuickAddCatalog {
  schema: number;
  /** ISO-4217 code, for display in the Intent's amount step. */
  currencyCode: string;
  /** Minor units per major unit, so Swift turns "175" into 17500 exactly. */
  minorUnitFactor: number;
  types: QuickAddCatalogType[];
  categories: QuickAddCatalogCategory[];
}

/**
 * Builds the catalog for the offered types, in catalog order. Labels are
 * resolved by the caller (i18n lives at the UI edge); the category
 * population is exactly the app's own catalog, so the menu never drifts.
 */
export function buildQuickAddCatalog(options: {
  currencyCode: string;
  minorUnitFactor: number;
  typeLabel: (type: MovementType) => string;
  categoryLabel: (categoryId: string) => string;
}): QuickAddCatalog {
  const types = QUICK_ADD_TYPES.map((id) => ({ id, label: options.typeLabel(id) }));
  const categories = CATEGORIES.filter((category) => QUICK_ADD_TYPES.includes(category.type)).map(
    (category) => ({
      id: category.id,
      type: category.type,
      label: options.categoryLabel(category.id),
    }),
  );
  return {
    schema: QUICK_ADD_CATALOG_SCHEMA,
    currencyCode: options.currencyCode,
    minorUnitFactor: options.minorUnitFactor,
    types,
    categories,
  };
}
