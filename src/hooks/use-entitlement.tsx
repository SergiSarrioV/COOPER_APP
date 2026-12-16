/**
 * COOPER Pro entitlement context. Lives in the hooks horizontal because any
 * feature may gate a surface on Pro (hooks → data is a sanctioned downward
 * import, like use-settings).
 *
 * StoreKit is the source of truth; this provider boots INSTANTLY from the
 * cached flag (so no gate flashes the wrong state) and then reconciles with
 * StoreKit asynchronously. Crucially it only ever DOWNGRADES to free when the
 * store actually answered "not owned" — an unreachable store (offline, module
 * not yet linked) leaves the cached entitlement untouched, so Pro survives
 * offline.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { PRO_PRODUCT_ID } from '@/core/pro';
import { loadProEntitlement, saveProEntitlement } from '@/data/entitlement-repository';
import {
  addPurchaseListeners,
  CAN_REDEEM_CODE,
  endPurchases,
  fetchProProduct,
  finishProTransaction,
  initPurchases,
  isProOwned,
  presentProCodeRedemption,
  requestProPurchase,
  restorePro,
  type ProProduct,
} from '@/data/purchases';

export type PurchaseOutcome = 'success' | 'cancelled' | 'error';
export type RestoreOutcome = 'restored' | 'none' | 'error';
/** `opened` only says Apple's sheet appeared — the grant, if any, lands later
 * through the purchase listener. There is deliberately no 'redeemed' outcome:
 * Apple never tells us whether a code was entered. */
export type RedeemOutcome = 'opened' | 'unavailable';

interface EntitlementContextValue {
  /** Whether COOPER Pro is unlocked. Cached, so it is correct offline. */
  isPro: boolean;
  /** False until the cached flag is read — gate anything that must not flash
   * a locked state before the real value is known. */
  ready: boolean;
  /** The Pro product with its store-localized price, or null if unavailable. */
  product: ProProduct | null;
  /** Whether the App Store code-redemption sheet exists on this platform —
   * hide the entry point when false rather than shipping a button that fails. */
  canRedeem: boolean;
  /** Runs the native purchase flow. */
  purchase: () => Promise<PurchaseOutcome>;
  /** Restores a previous purchase (Apple-required recovery). */
  restore: () => Promise<RestoreOutcome>;
  /** Opens Apple's sheet for redeeming an App Store offer code. Resolving does
   * NOT mean Pro was granted — a redeemed code arrives through the purchase
   * listener, which flips `isPro` on its own. */
  redeem: () => Promise<RedeemOutcome>;
  /** Re-queries StoreKit and reconciles the cached flag. */
  refresh: () => Promise<void>;
}

const EntitlementContext = createContext<EntitlementContextValue>({
  isPro: false,
  ready: false,
  product: null,
  canRedeem: false,
  purchase: async () => 'error',
  restore: async () => 'error',
  redeem: async () => 'unavailable',
  refresh: async () => {},
});

function isUserCancelled(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 'user-cancelled'
  );
}

export function EntitlementProvider({ children }: { children: ReactNode }) {
  const [isPro, setIsPro] = useState(false);
  const [ready, setReady] = useState(false);
  const [product, setProduct] = useState<ProProduct | null>(null);

  const applyPro = useCallback(async (value: boolean) => {
    setIsPro(value);
    await saveProEntitlement(value);
  }, []);

  // 1) Instant boot from the cached flag.
  useEffect(() => {
    let cancelled = false;
    loadProEntitlement().then((cached) => {
      if (!cancelled) {
        setIsPro(cached);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2) Open the store, wire listeners, reconcile the entitlement.
  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void (async () => {
      const connected = await initPurchases();
      if (!active || !connected) {
        return;
      }
      unsubscribe = addPurchaseListeners(
        (incoming) => {
          if (incoming.productId !== PRO_PRODUCT_ID) {
            return;
          }
          void finishProTransaction(incoming).then(() => {
            if (active) {
              void applyPro(true);
            }
          });
        },
        () => {
          // Errors are surfaced through the purchase()/restore() return value.
        },
      );
      const [owned, prod] = await Promise.all([isProOwned(), fetchProProduct()]);
      if (!active) {
        return;
      }
      setProduct(prod);
      if (owned !== null) {
        await applyPro(owned);
      }
    })();
    return () => {
      active = false;
      unsubscribe();
      void endPurchases();
    };
  }, [applyPro]);

  const refresh = useCallback(async () => {
    const owned = await isProOwned();
    if (owned !== null) {
      await applyPro(owned);
    }
  }, [applyPro]);

  const purchase = useCallback(async (): Promise<PurchaseOutcome> => {
    try {
      await requestProPurchase();
      await applyPro(true);
      return 'success';
    } catch (error) {
      return isUserCancelled(error) ? 'cancelled' : 'error';
    }
  }, [applyPro]);

  const restore = useCallback(async (): Promise<RestoreOutcome> => {
    try {
      await restorePro();
      const owned = await isProOwned();
      if (owned !== null) {
        await applyPro(owned);
      }
      return owned ? 'restored' : 'none';
    } catch {
      return 'error';
    }
  }, [applyPro]);

  const redeem = useCallback(async (): Promise<RedeemOutcome> => {
    // No `applyPro` here on purpose: presenting the sheet proves nothing. If a
    // code is accepted, StoreKit delivers a transaction to the listener wired
    // above, and that is the single path that grants Pro.
    return (await presentProCodeRedemption()) ? 'opened' : 'unavailable';
  }, []);

  const value = useMemo(
    () => ({
      isPro,
      ready,
      product,
      canRedeem: CAN_REDEEM_CODE,
      purchase,
      restore,
      redeem,
      refresh,
    }),
    [isPro, ready, product, purchase, restore, redeem, refresh],
  );

  return <EntitlementContext.Provider value={value}>{children}</EntitlementContext.Provider>;
}

/** COOPER Pro entitlement and its purchase/restore actions. */
export function useEntitlement(): EntitlementContextValue {
  return useContext(EntitlementContext);
}
