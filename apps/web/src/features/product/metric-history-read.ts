import type { ProductMetricHistoryResult } from '@stackplore/api-client';

import type { ProductApi } from './product-api';

const pageSize = 200;
const maximumReads = 6;

/**
 * The server returns the oldest 200 samples of a window. Continue from the last observed time,
 * within a fixed number of reads, so a chart covers its window or stays marked as partial.
 */
export async function readMetricWindow(
  api: Pick<ProductApi, 'listMetricHistory'>,
  options: {
    readonly from: string;
    readonly to: string;
    readonly signal: AbortSignal;
    readonly sourceId?: string;
  },
): Promise<ProductMetricHistoryResult> {
  let page = await api.listMetricHistory(options);
  const items = new Map(page.items.map((sample) => [sample.id, sample]));
  for (let read = 1; read < maximumReads; read += 1) {
    const last = page.items.at(-1)?.sampled_at;
    if (
      page.reason_code !== 'source.metric_history_limited' ||
      page.items.length < pageSize ||
      last === undefined ||
      last === page.items[0]?.sampled_at
    )
      break;
    page = await api.listMetricHistory({ ...options, from: last });
    for (const sample of page.items) items.set(sample.id, sample);
  }
  return { ...page, items: [...items.values()] };
}
