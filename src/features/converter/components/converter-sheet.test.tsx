import { Pressable, Text } from 'react-native';

import { ConverterSheetProvider, useConverterSheet } from '@/hooks/use-converter-sheet';
import { fireEvent, renderWithProviders, screen } from '@/test/test-utils';

import { ConverterSheet } from './converter-sheet';

// The screen itself pulls in the FX engine/state; the SHEET's job is only to
// mount it while visible and hand it an onClose. Double the screen so we test
// exactly that responsibility against the real visibility context.
jest.mock('../screens/converter-screen', () => {
  const React = require('react');
  const { Pressable: P, Text: T } = require('react-native');
  return {
    __esModule: true,
    ConverterScreen: ({ onClose }: { onClose: () => void }) =>
      React.createElement(
        P,
        { accessibilityRole: 'button', accessibilityLabel: 'close-converter', onPress: onClose },
        React.createElement(T, null, 'CONVERTER_SCREEN'),
      ),
  };
});

/** Exposes the context's open() so a tap can flip visibility, like the app does. */
function Opener() {
  const { open } = useConverterSheet();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="open-converter" onPress={open}>
      <Text>OPEN</Text>
    </Pressable>
  );
}

describe('ConverterSheet', () => {
  it('mounts the converter only while visible and closes it again', () => {
    renderWithProviders(
      <ConverterSheetProvider>
        <Opener />
        <ConverterSheet />
      </ConverterSheetProvider>,
    );

    // Closed on mount: the screen is not in the tree.
    expect(screen.queryByText('CONVERTER_SCREEN')).toBeNull();

    // Opening from anywhere shows it...
    fireEvent.press(screen.getByLabelText('open-converter'));
    expect(screen.getByText('CONVERTER_SCREEN')).toBeOnTheScreen();

    // ...and the screen's own close handler dismisses it.
    fireEvent.press(screen.getByLabelText('close-converter'));
    expect(screen.queryByText('CONVERTER_SCREEN')).toBeNull();
  });
});
