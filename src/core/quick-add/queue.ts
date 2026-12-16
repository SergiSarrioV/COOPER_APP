/**
 * Quick-add queue — the contract between the native App Intent and the app.
 *
 * The App Intent (Control Center / Siri / Shortcuts) runs in a SEPARATE
 * process and cannot touch the app's SQLite store, so it appends captured
 * movements to a JSON queue in the shared App Group. The app drains that
 * queue into the Registro on its next foreground. This module is the pure,
 * versioned shape both sides agree on, plus a forgiving parser (same
 * anticorruption policy as the repositories: never throws, drops bad rows).
 *
 * Pure TypeScript: no react/expo. Money is integer minor units.
 */

import { isKnownCategory, type Movement, type MovementStatus, type MovementType } from '@/core/finance';

/** Bump when the on-disk shape changes; the drain drops other versions. */
export const QUICK_ADD_QUEUE_SCHEMA = 1;

/** One movement captured by the App Intent, awaiting import into the log. */
export interface QuickAddQueueItem {
  /** Stable id from the enqueuer (a UUID). Reused as the Movement id so a
   * re-drain after a crash mid-import replaces instead of duplicating. */
  id: string;
  type: MovementType;
  categoryId: string;
  concept: string;
  /** Positive integer minor units of the app currency. */
  amountCents: number;
  /** ISO `YYYY-MM-DD` (the enqueuer stamps "today"). */
  dateISO: string;
  status: MovementStatus;
}

/** The canonical on-disk payload the App Intent writes. */
interface QuickAddQueueEnvelope {
  schema?: number;
  items?: unknown;
}

const TYPES: readonly MovementType[] = ['income', 'expense', 'saving'];
const STATUSES: readonly MovementStatus[] = ['paid', 'pending'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidItem(value: unknown): value is QuickAddQueueItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    item.id !== '' &&
    typeof item.type === 'string' &&
    TYPES.includes(item.type as MovementType) &&
    typeof item.categoryId === 'string' &&
    isKnownCategory(item.categoryId, item.type as MovementType) &&
    typeof item.concept === 'string' &&
    typeof item.amountCents === 'number' &&
    Number.isInteger(item.amountCents) &&
    item.amountCents > 0 &&
    typeof item.dateISO === 'string' &&
    ISO_DATE_RE.test(item.dateISO) &&
    typeof item.status === 'string' &&
    STATUSES.includes(item.status as MovementStatus)
  );
}

/**
 * Parses the App Group queue payload into valid items, dropping anything
 * corrupt (never throws). Accepts the `{ schema, items }` envelope — an
 * unknown schema yields [] — and, defensively, a bare array.
 */
export function parseQuickAddQueue(raw: string | null | undefined): QuickAddQueueItem[] {
  if (raw == null || raw === '') {
    return [];
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  let items: unknown;
  if (Array.isArray(parsed)) {
    items = parsed;
  } else if (typeof parsed === 'object' && parsed !== null) {
    const envelope = parsed as QuickAddQueueEnvelope;
    if (envelope.schema !== QUICK_ADD_QUEUE_SCHEMA) {
      return [];
    }
    items = envelope.items;
  } else {
    return [];
  }

  return Array.isArray(items) ? items.filter(isValidItem) : [];
}

/**
 * Turns a queued item into a Registro movement. The id is DERIVED from the
 * item's stable id (`qa-<uuid>`), so importing the same item twice — e.g. a
 * crash between saving and clearing the queue — replaces rather than
 * duplicates (`saveMovement` is by-id idempotent).
 */
export function queueItemToMovement(item: QuickAddQueueItem): Movement {
  return {
    id: `qa-${item.id}`,
    dateISO: item.dateISO,
    type: item.type,
    categoryId: item.categoryId,
    concept: item.concept,
    amountCents: item.amountCents,
    status: item.status,
  };
}
