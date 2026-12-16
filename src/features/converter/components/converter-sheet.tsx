import { Modal } from 'react-native';

import { useConverterSheet } from '@/hooks/use-converter-sheet';

import { ConverterScreen } from '../screens/converter-screen';

/**
 * App-shell chrome (mounted once in the root layout): the converter as a
 * native page sheet. The screen mounts on open so each visit starts with a
 * fresh daily-rates check, and unmounts on close.
 */
export function ConverterSheet() {
  const { visible, close } = useConverterSheet();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      // Android back button and the iOS swipe-down gesture respectively —
      // both must clear `visible` or the sheet could never reopen.
      onRequestClose={close}
      onDismiss={close}>
      {visible && <ConverterScreen onClose={close} />}
    </Modal>
  );
}
