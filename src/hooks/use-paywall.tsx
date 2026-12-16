/**
 * Visibility state of the COOPER Pro paywall sheet.
 *
 * Like the converter, the paywall is app-shell chrome (a modal sheet mounted
 * once in the root layout): native tabs accept no extra routes without a
 * visible trigger, and features can't import each other, so every gated
 * surface and the sheet meet here, in a horizontal. Any locked surface calls
 * `open()`; the shell-mounted sheet observes `visible`.
 */

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface PaywallValue {
  visible: boolean;
  open: () => void;
  close: () => void;
}

const PaywallContext = createContext<PaywallValue>({
  visible: false,
  open: () => {},
  close: () => {},
});

export function PaywallProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const open = useCallback(() => setVisible(true), []);
  const close = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ visible, open, close }), [visible, open, close]);
  return <PaywallContext.Provider value={value}>{children}</PaywallContext.Provider>;
}

/** Open/close the Pro paywall from anywhere in the app. */
export function usePaywall(): PaywallValue {
  return useContext(PaywallContext);
}
