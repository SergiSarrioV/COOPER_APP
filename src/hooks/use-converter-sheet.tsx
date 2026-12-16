/**
 * Visibility state of the currency-converter sheet.
 *
 * The converter is app-shell chrome (a modal sheet mounted once in the root
 * layout, like the onboarding gate) because native tabs accept no extra
 * routes without a visible trigger. Features can't import each other, so
 * the Dashboard's header button and the sheet meet here, in a horizontal:
 * the button calls `open()`, the shell-mounted sheet observes `visible`.
 */

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface ConverterSheetValue {
  visible: boolean;
  open: () => void;
  close: () => void;
}

const ConverterSheetContext = createContext<ConverterSheetValue>({
  visible: false,
  open: () => {},
  close: () => {},
});

export function ConverterSheetProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ visible, open, close }), [visible, open, close]);
  return <ConverterSheetContext.Provider value={value}>{children}</ConverterSheetContext.Provider>;
}

/** Open/close the converter sheet from anywhere in the app. */
export function useConverterSheet(): ConverterSheetValue {
  return useContext(ConverterSheetContext);
}
