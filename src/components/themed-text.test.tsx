import { renderWithProviders, screen } from '@/test/test-utils';

import { ThemedText } from './themed-text';

describe('ThemedText', () => {
  it('renders its text content for the user', () => {
    renderWithProviders(<ThemedText>Hola COOPER</ThemedText>);
    expect(screen.getByText('Hola COOPER')).toBeOnTheScreen();
  });

  it('caps dynamic type on hero "display" numbers so amounts never wrap mid-digit', () => {
    renderWithProviders(<ThemedText type="display">1.234,56 €</ThemedText>);
    expect(screen.getByText('1.234,56 €').props.maxFontSizeMultiplier).toBe(1.5);
  });

  it('leaves the font multiplier unconstrained for normal text', () => {
    renderWithProviders(<ThemedText>texto normal</ThemedText>);
    expect(screen.getByText('texto normal').props.maxFontSizeMultiplier).toBeUndefined();
  });
});
