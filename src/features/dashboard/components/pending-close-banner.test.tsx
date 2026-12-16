import { formatMonthKey } from '@/utils/dates';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { PendingCloseBanner } from './pending-close-banner';

describe('PendingCloseBanner', () => {
  it('names the still-open month and the nudge toward the check', () => {
    renderWithProviders(<PendingCloseBanner monthKey="2026-06" onPress={() => {}} />);

    const month = formatMonthKey('2026-06', 'es');
    expect(screen.getByText(`${month} sigue sin cerrar`)).toBeOnTheScreen();
    expect(
      screen.getByText('Revisa el Check mensual y decide qué hacer con lo que sobró.'),
    ).toBeOnTheScreen();
  });

  it('jumps to that month when tapped', () => {
    const onPress = jest.fn();
    renderWithProviders(<PendingCloseBanner monthKey="2026-06" onPress={onPress} />);

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledWith('2026-06');
  });
});
