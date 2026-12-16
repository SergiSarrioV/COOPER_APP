import { describe, expect, it } from 'vitest';

import { isFeatureLocked, PRO_FEATURES, PRO_PRODUCT_ID } from './pro';

describe('pro gating', () => {
  it('exposes the App Store product id', () => {
    expect(PRO_PRODUCT_ID).toBe('com.sergisarrio.cooper.pro');
  });

  it('locks every Pro feature when the user is not Pro', () => {
    for (const feature of PRO_FEATURES) {
      expect(isFeatureLocked(feature, false)).toBe(true);
    }
  });

  it('unlocks every Pro feature when the user is Pro', () => {
    for (const feature of PRO_FEATURES) {
      expect(isFeatureLocked(feature, true)).toBe(false);
    }
  });

  it('lists the gated surfaces without duplicates', () => {
    expect(new Set(PRO_FEATURES).size).toBe(PRO_FEATURES.length);
  });
});
