import { renderWithProviders, screen } from '@/test/test-utils';

import { HintRow } from './hint-row';

describe('HintRow', () => {
  it('renders the given title and hint', () => {
    renderWithProviders(<HintRow title="Consejo" hint="toca aquí" />);
    expect(screen.getByText('Consejo')).toBeOnTheScreen();
    expect(screen.getByText('toca aquí')).toBeOnTheScreen();
  });
});
