/**
 * Date helpers for the finance domain. Movements store dates as ISO
 * `YYYY-MM-DD` strings; months are grouped by `YYYY-MM` keys.
 */

/** Today's date as an ISO `YYYY-MM-DD` string (device timezone). */
export function todayISO(): string {
  const now = new Date();
  return toISODate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Parses user-typed dates in day/month/year order (`31/12/2026`) or ISO
 * `2026-12-31`. Day-first is the app-wide rule, so this matches what
 * `formatISODate`/`dateInputExample` display and prefill — dates with day ≤ 12
 * never silently flip day and month, regardless of language.
 *
 * @returns The ISO `YYYY-MM-DD` string, or `null` when the text is not a
 * real calendar date.
 */
export function parseDateInput(input: string): string | null {
  const text = input.trim();

  let year: number;
  let month: number;
  let day: number;

  const separated = text.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2}|\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (separated != null) {
    day = Number(separated[1]);
    month = Number(separated[2]);
    year = Number(separated[3]);
    if (year < 100) year += 2000;
  } else if (iso != null) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }

  const candidate = new Date(year, month - 1, day);
  const isRealDate =
    candidate.getFullYear() === year &&
    candidate.getMonth() === month - 1 &&
    candidate.getDate() === day;
  return isRealDate ? toISODate(year, month, day) : null;
}

/**
 * Formats an ISO `YYYY-MM-DD` date as `DD/MM/YYYY`. Day/month/year is the
 * app-wide numeric-date order (see `parseDateInput`), independent of language.
 */
export function formatISODate(dateISO: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  return `${day}/${month}/${year}`;
}

/** Human-readable month for a `YYYY-MM` key (e.g. "julio de 2026"). */
export function formatMonthKey(monthKey: string, languageTag: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(languageTag, {
    month: 'long',
    year: 'numeric',
  });
}

/** Short month for chart axes (e.g. "jul"). */
export function formatMonthKeyShort(monthKey: string, languageTag: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(languageTag, { month: 'short' });
}

/** Compact day for the dashboard date button (e.g. "8 jul 2026"). */
export function formatDayShort(dateISO: string, languageTag: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(languageTag, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Full day for period captions (e.g. "8 de julio de 2026"). */
export function formatDayLong(dateISO: string, languageTag: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(languageTag, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Inclusive range caption (e.g. "6 jul – 12 jul 2026"). Built by hand —
 * Hermes' Intl has no reliable `formatRange`.
 */
export function formatRangeLabel(startISO: string, endISO: string, languageTag: string): string {
  const [startYear, startMonth, startDay] = startISO.split('-').map(Number);
  const start = new Date(startYear, startMonth - 1, startDay).toLocaleDateString(languageTag, {
    day: 'numeric',
    month: 'short',
  });
  return `${start} – ${formatDayShort(endISO, languageTag)}`;
}

/** Day/month/year example (`31/12/2026`) for date inputs (help/error copy). */
export function dateInputExample(): string {
  return formatISODate('2026-12-31');
}

/**
 * Masks a date field as the user types: digits get grouped `##/##/####`
 * (e.g. `06122026` → `06/12/2026`), and a typed separator closes the current
 * group early, padding it (`6/` → `06/`). Day/month/year is the order
 * `parseDateInput` expects — the mask only places separators.
 */
export function maskDateInput(text: string): string {
  // groups[0]/groups[1] are the two 2-digit parts, groups[2] the year.
  const groups = ['', '', ''];
  let current = 0;
  for (const char of text) {
    if (char >= '0' && char <= '9') {
      if (current < 2 && groups[current].length === 2) {
        current++;
      }
      if (groups[current].length < (current === 2 ? 4 : 2)) {
        groups[current] += char;
      }
    } else if ((char === '/' || char === '-' || char === '.') && current < 2) {
      // A separator only counts once the group has content ("//" stays "/").
      if (groups[current].length > 0) {
        groups[current] = groups[current].padStart(2, '0');
        current++;
      }
    }
  }
  let masked = groups[0];
  if (current >= 1 || groups[1] !== '') {
    masked += `/${groups[1]}`;
  }
  if (current >= 2 || groups[2] !== '') {
    masked += `/${groups[2]}`;
  }
  return masked;
}

/** Same day of month in `monthKey`, clamped to the month's last day. */
export function clampDayToMonth(monthKey: string, day: number): string {
  const [year, month] = monthKey.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return `${monthKey}-${String(Math.min(day, lastDay)).padStart(2, '0')}`;
}

function toISODate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
