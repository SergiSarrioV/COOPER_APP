/**
 * CSV export of the movements log ("Registro"), for spreadsheets — the
 * project's Excel origin. Localization is injected by the caller: labels come
 * from i18n and the delimiter/decimal pair follows the app language (Spanish
 * Excel expects `;` + decimal comma; English expects `,` + decimal point).
 */

import type { Movement, MovementStatus, MovementType } from '../finance';

export interface MovementsCsvOptions {
  delimiter: ';' | ',';
  decimalSeparator: ',' | '.';
  /**
   * Minor-unit exponent of the active currency (2 for EUR/USD…, 0 for
   * CLP/COP). Injected by the caller — like `decimalSeparator` — so this pure
   * formatter never assumes 2 decimals: a 0-decimal amount is whole units, not
   * cents, and must export as `1500`, not `15,00`.
   */
  fractionDigits: number;
  /** Column headers, in output order: date, type, category, concept, amount, status. */
  headers: [string, string, string, string, string, string];
  typeLabels: Record<MovementType, string>;
  statusLabels: Record<MovementStatus, string>;
  categoryLabel: (categoryId: string) => string;
  /** Formats an ISO `YYYY-MM-DD` for the spreadsheet locale. */
  formatDate: (dateISO: string) => string;
}

/** `cooper-movements-2026-07-10.csv` — brand-neutral across both languages. */
export function movementsCsvFileName(dateISO: string): string {
  return `cooper-movements-${dateISO}.csv`;
}

/**
 * Renders the log as CSV, oldest movement first (chronological reads best in
 * a spreadsheet). Prefixed with a UTF-8 BOM so Excel decodes accents.
 */
export function movementsToCsv(movements: Movement[], options: MovementsCsvOptions): string {
  const { delimiter } = options;
  const rows = [...movements]
    .sort((a, b) => (a.dateISO < b.dateISO ? -1 : a.dateISO > b.dateISO ? 1 : 0))
    .map((movement) =>
      [
        options.formatDate(movement.dateISO),
        options.typeLabels[movement.type],
        options.categoryLabel(movement.categoryId),
        movement.concept,
        minorToDecimal(movement.amountCents, options.decimalSeparator, options.fractionDigits),
        options.statusLabels[movement.status],
      ]
        .map((field) => escapeCsvField(field, delimiter))
        .join(delimiter),
    );
  const header = options.headers
    .map((field) => escapeCsvField(field, delimiter))
    .join(delimiter);
  return '\uFEFF' + [header, ...rows].join('\r\n') + '\r\n';
}

/**
 * Integer minor units → plain decimal digits so spreadsheets parse numbers.
 * 2-decimal: 123456 → `1234.56` / `1234,56`. 0-decimal (CLP/COP): whole units,
 * so 1500 → `1500` (no separator, no phantom cents).
 */
function minorToDecimal(
  amountMinor: number,
  decimalSeparator: ',' | '.',
  fractionDigits: number,
): string {
  if (fractionDigits === 0) {
    return String(amountMinor);
  }
  const factor = 10 ** fractionDigits;
  const units = Math.floor(amountMinor / factor);
  const fraction = (amountMinor % factor).toString().padStart(fractionDigits, '0');
  return `${units}${decimalSeparator}${fraction}`;
}

function escapeCsvField(field: string, delimiter: ';' | ','): string {
  if (field.includes(delimiter) || field.includes('"') || /[\r\n]/.test(field)) {
    return `"${field.replaceAll('"', '""')}"`;
  }
  return field;
}
