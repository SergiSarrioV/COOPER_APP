import { useCallback, useEffect, useState } from 'react';

import { type FxSeries } from '@/core/fx';
import {
  loadManualFxRate,
  refreshFxRates,
  saveManualFxRate,
  type ManualFxRate,
} from '@/data/fx-repository';
import { todayISO } from '@/utils/dates';

export interface UseFxResult {
  /** True until the first load (cache + at most one fetch) settles. */
  loading: boolean;
  /** Newest cached ECB series; null when nothing was ever downloaded. */
  series: FxSeries | null;
  /** True when the series comes from a previous day (fetch failed today). */
  stale: boolean;
  manual: ManualFxRate | null;
  saveManual: (rate: ManualFxRate) => Promise<void>;
}

/**
 * ECB rates, refreshed at most once per calendar day. Shared horizontal
 * (hooks → data is a sanctioned downward import): the converter drives it,
 * and the Dashboard reads the same series for the secondary-currency
 * subtitle — features must not import each other.
 */
export function useFx(): UseFxResult {
  const [loading, setLoading] = useState(true);
  const [series, setSeries] = useState<FxSeries | null>(null);
  const [stale, setStale] = useState(false);
  const [manual, setManual] = useState<ManualFxRate | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([refreshFxRates(), loadManualFxRate()])
      .then(([stored, storedManual]) => {
        if (!cancelled) {
          setSeries(stored?.series ?? null);
          setStale(stored != null && stored.fetchedAtISO.slice(0, 10) !== todayISO());
          setManual(storedManual);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saveManual = useCallback(async (rate: ManualFxRate) => {
    await saveManualFxRate(rate);
    setManual(rate);
  }, []);

  return { loading, series, stale, manual, saveManual };
}
