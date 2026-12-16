import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { HierarchyGuideSheet } from './hierarchy-guide-sheet';

describe('HierarchyGuideSheet', () => {
  it('renders the manual with all five chapters and closes on "Hecho"', () => {
    const onClose = jest.fn();
    renderWithProviders(<HierarchyGuideSheet visible onClose={onClose} />);

    expect(screen.getByText('Cómo funciona la Escalera')).toBeOnTheScreen();

    // The five chapters, in reading order.
    expect(screen.getByText('Los 5 niveles')).toBeOnTheScreen();
    expect(screen.getByText('Tus datos y los automáticos')).toBeOnTheScreen();
    expect(screen.getByText('Tus deudas')).toBeOnTheScreen();
    expect(screen.getByText('Tus objetivos')).toBeOnTheScreen();
    expect(screen.getByText('El cierre mensual')).toBeOnTheScreen();

    fireEvent.press(screen.getByText('Hecho'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders nothing while hidden', () => {
    renderWithProviders(<HierarchyGuideSheet visible={false} onClose={() => {}} />);
    expect(screen.queryByText('Cómo funciona la Escalera')).toBeNull();
  });
});
