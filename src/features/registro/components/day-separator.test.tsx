import { formatDayLong } from '@/utils/dates';
import { renderWithProviders, screen } from '@/test/test-utils';

import { DaySeparator } from './day-separator';

describe('DaySeparator', () => {
  it('shows the localized long-form day the user is reading', () => {
    renderWithProviders(<DaySeparator dateISO="2026-07-08" />);

    // "8 de julio de 2026" in Spanish — computed from the util so the test
    // survives host-ICU differences.
    expect(screen.getByText(formatDayLong('2026-07-08', 'es'))).toBeOnTheScreen();
  });

  it('exposes the day as one header node for assistive tech', () => {
    renderWithProviders(<DaySeparator dateISO="2026-07-08" />);

    const header = screen.getByRole('header');
    expect(header).toBeOnTheScreen();
    // The accessibility label matches the visible date: one spoken heading.
    expect(screen.getByLabelText(formatDayLong('2026-07-08', 'es'))).toBe(header);
  });
});
