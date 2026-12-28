import type { ProductMetricHistoryResult, ProductMetricSample } from '@stackplore/api-client';
import { describe, expect, it, vi } from 'vitest';

import { readMetricWindow } from './metric-history-read';
import type { ProductApi } from './product-api';

const at = (second: number) => new Date(Date.UTC(2026, 7, 16, 8, 0, second)).toISOString();
const sample = (second: number, slot: number): ProductMetricSample => ({
  id: `sample_${String(second)}_${String(slot)}`,
  resource_id: `r1_${'A'.repeat(43)}`,
  name: 'cpu.usage.cores',
  unit: 'cores',
  value: 1,
  sampled_at: at(second),
  interval_seconds: 1,
  synthetic: true,
});
const page = (items: ProductMetricSample[], limited: boolean): ProductMetricHistoryResult => ({
  availability: 'available',
  completeness: limited ? 'partial' : 'complete',
  observed_at: at(59),
  items,
  ...(limited ? { reason_code: 'source.metric_history_limited' } : {}),
});
const full = (from: number) =>
  Array.from({ length: 200 }, (_, index) => sample(from + Math.floor(index / 50), index % 50));
const options = { from: at(0), to: at(59), signal: new AbortController().signal };

describe('metric window reads', () => {
  it('uses one read when the server returns the whole window', async () => {
    const listMetricHistory = vi
      .fn<ProductApi['listMetricHistory']>()
      .mockResolvedValue(page([sample(1, 0)], false));
    expect((await readMetricWindow({ listMetricHistory }, options)).items).toHaveLength(1);
    expect(listMetricHistory).toHaveBeenCalledTimes(1);
  });

  it('continues from the last time and does not repeat shared samples', async () => {
    const listMetricHistory = vi
      .fn<ProductApi['listMetricHistory']>()
      .mockResolvedValueOnce(page(full(0), true))
      .mockResolvedValueOnce(page([sample(3, 49), sample(4, 0)], false));
    const result = await readMetricWindow({ listMetricHistory }, options);
    expect(listMetricHistory.mock.calls[1]?.[0]).toMatchObject({ from: at(3), to: at(59) });
    expect(result.items).toHaveLength(201);
    expect(result.completeness).toBe('complete');
  });

  it('stops after a fixed number of reads and stays partial', async () => {
    let start = 0;
    const listMetricHistory = vi.fn<ProductApi['listMetricHistory']>().mockImplementation(() => {
      const items = full(start);
      start += 3;
      return Promise.resolve(page(items, true));
    });
    const result = await readMetricWindow({ listMetricHistory }, options);
    expect(listMetricHistory).toHaveBeenCalledTimes(6);
    expect(result.completeness).toBe('partial');
  });
});
