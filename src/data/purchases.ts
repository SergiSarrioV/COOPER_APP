/**
 * StoreKit 2 adapter for the COOPER Pro unlock, over `expo-iap` (client-only,
 * no backend — entitlements are verified on-device against Apple's signed
 * transactions). This is the ONLY module that talks to the store; every side
 * effect of buying/restoring lives here, so `use-entitlement` stays a thin
 * orchestrator and `core/pro` stays pure.
 *
 * Every call is defensive: the native module is absent on web and before the
 * dev client is rebuilt with `expo-iap` linked, and the store can be
 * unreachable offline. Reads therefore degrade to "not owned / unavailable"
 * (never throw), so the app keeps working and the cached entitlement wins.
 */

import {
  endConnection,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  presentCodeRedemptionSheetIOS,
  purchaseErrorListener,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Purchase,
} from 'expo-iap';
import { Platform } from 'react-native';

import { PRO_PRODUCT_ID } from '@/core/pro';

/** The Pro product as the paywall needs it: a store-localized price string. */
export interface ProProduct {
  id: string;
  displayPrice: string;
  title: string;
}

let connected = false;

/** Opens the store connection once. Returns whether it is usable — false when
 * the native module is missing (web / not-yet-rebuilt) or the store fails. */
export async function initPurchases(): Promise<boolean> {
  if (connected) {
    return true;
  }
  try {
    connected = (await initConnection()) === true;
  } catch {
    connected = false;
  }
  return connected;
}

/** Closes the store connection (on teardown). */
export async function endPurchases(): Promise<void> {
  if (!connected) {
    return;
  }
  try {
    await endConnection();
  } catch {
    // ignore — nothing to release if it never opened.
  } finally {
    connected = false;
  }
}

/** Loads the Pro product (localized price) or null if unavailable. */
export async function fetchProProduct(): Promise<ProProduct | null> {
  try {
    const products = await fetchProducts({ skus: [PRO_PRODUCT_ID], type: 'in-app' });
    const product = (products ?? []).find((p) => p.id === PRO_PRODUCT_ID);
    if (!product) {
      return null;
    }
    return { id: product.id, displayPrice: product.displayPrice, title: product.title };
  } catch {
    return null;
  }
}

/** Whether the user currently owns Pro, per StoreKit's verified transactions.
 * Tri-state and never throws: `true`/`false` when the store answered, `null`
 * when it could not be reached (module missing, offline). The caller must
 * treat `null` as "unknown" and keep the cached entitlement — never downgrade
 * a Pro user to free just because the store was unreachable. */
export async function isProOwned(): Promise<boolean | null> {
  try {
    const purchases = await getAvailablePurchases();
    if (purchases == null) {
      return null;
    }
    return purchases.some((p) => p.productId === PRO_PRODUCT_ID);
  } catch {
    return null;
  }
}

/** Starts the native purchase flow for Pro. Resolves when StoreKit settles;
 * the grant is also delivered to the purchase listener. Throws on failure so
 * the caller can tell a user cancel from a real error. */
export async function requestProPurchase(): Promise<void> {
  await requestPurchase({ request: { apple: { sku: PRO_PRODUCT_ID } }, type: 'in-app' });
}

/** Asks StoreKit to restore previous purchases (Apple-required recovery). */
export async function restorePro(): Promise<void> {
  await restorePurchases();
}

/** Whether Apple's offer-code redemption sheet can be shown at all. iOS-only:
 * `presentCodeRedemptionSheetIOS` has no Android/web implementation, so the
 * entry point must be hidden elsewhere rather than fail on tap. */
export const CAN_REDEEM_CODE = Platform.OS === 'ios';

/** Opens Apple's offer-code redemption sheet, where the user types an App Store
 * code for Pro. Defensive like every call here: `false` when the sheet cannot
 * be shown (non-iOS, store unreachable, native module not linked), never throws.
 *
 * ⚠️ `true` means "the sheet was presented", NOT "a code was redeemed" — Apple
 * reports no outcome. A successful redemption arrives out of band as a normal
 * transaction through `addPurchaseListeners`, which is what actually grants Pro. */
export async function presentProCodeRedemption(): Promise<boolean> {
  if (!CAN_REDEEM_CODE) {
    return false;
  }
  try {
    return (await presentCodeRedemptionSheetIOS()) === true;
  } catch {
    return false;
  }
}

/** Marks a Pro transaction as finished (non-consumable). Idempotent enough:
 * finishing an already-finished transaction is a harmless no-op we swallow. */
export async function finishProTransaction(purchase: Purchase): Promise<void> {
  try {
    await finishTransaction({ purchase, isConsumable: false });
  } catch {
    // already finished, or the store is unavailable — nothing to recover.
  }
}

/** Registers StoreKit listeners; returns an unsubscribe. The update listener
 * catches out-of-band grants too (Ask to Buy, promoted purchases). */
export function addPurchaseListeners(
  onPurchase: (purchase: Purchase) => void,
  onError: (error: unknown) => void,
): () => void {
  const update = purchaseUpdatedListener(onPurchase);
  const error = purchaseErrorListener(onError);
  return () => {
    update.remove();
    error.remove();
  };
}
