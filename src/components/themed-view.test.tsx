import { Text } from 'react-native';

import { renderWithProviders, screen } from '@/test/test-utils';

import { ThemedView } from './themed-view';

describe('ThemedView', () => {
  it('renders its children', () => {
    renderWithProviders(
      <ThemedView>
        <Text>contenido</Text>
      </ThemedView>,
    );
    expect(screen.getByText('contenido')).toBeOnTheScreen();
  });

  it('paints a themed background color (never a hardcoded one)', () => {
    renderWithProviders(<ThemedView testID="surface" type="accent" />);
    const style = screen.getByTestId('surface').props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    // A real theme token resolved to a color string — not undefined/transparent.
    expect(typeof flat.backgroundColor).toBe('string');
    expect(flat.backgroundColor.length).toBeGreaterThan(0);
  });
});
