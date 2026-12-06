import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleProvider } from '../../i18n';
import { ProductProvider } from './product-context';
import { createProductApi, type ProductApi } from './product-api';
import { ResourceMetricsPanel } from './ResourceMetricsPanel';
const resource = `r1_${'A'.repeat(43)}`;
const at = '2026-10-17T08:00:00Z';
describe('resource metrics and retained health', () => {
  it('plots history against the linked range sent to the resource API', async () => {
    const range = { from: '2026-10-17T00:00:00Z', to: '2026-10-17T08:10:00Z' };
    const listMetricHistory = vi.fn<ProductApi['listMetricHistory']>().mockResolvedValue({
      availability: 'available',
      completeness: 'complete',
      observed_at: range.to,
      items: [
        {
          id: 'metric_one',
          resource_id: resource,
          name: 'cpu.usage.cores',
          unit: 'cores',
          value: 1,
          sampled_at: at,
          interval_seconds: 0,
          synthetic: true,
        },
      ],
    });
    const api: ProductApi = {
      ...createProductApi({ request: () => Promise.reject(new Error('unexpected')) }),
      listSources: vi.fn().mockResolvedValue([]),
      listMetricHistory,
      listHealthHistory: vi.fn().mockResolvedValue({
        availability: 'available',
        completeness: 'complete',
        observed_at: range.to,
        items: [],
      }),
    };
    const { container } = render(
      <LocaleProvider defaultLocale="en" storageKey="resource-history-test">
        <ProductProvider
          api={api}
          sourceId="source_demo"
          viewSearch={new URLSearchParams(range).toString()}
        >
          <ResourceMetricsPanel resourceId={resource} sourceId="source_demo" />
        </ProductProvider>
      </LocaleProvider>,
    );
    await screen.findByRole('img', { name: 'CPU trend' });
    expect(listMetricHistory.mock.calls[0]?.[0]).toMatchObject({
      ...range,
      resourceId: resource,
      sourceId: 'source_demo',
    });
    expect(
      [...container.querySelectorAll('.trend-time-axis time')].map((time) =>
        time.getAttribute('datetime'),
      ),
    ).toEqual([range.from, range.to]);
  });
  it('keeps a semantic health table when optional metric history fails', async () => {
    const api = {
      ...createProductApi({ request: () => Promise.reject(new Error('unexpected')) }),
      listSources: vi.fn().mockResolvedValue([]),
      listMetricHistory: vi.fn().mockRejectedValue(new Error('unavailable')),
      listHealthHistory: vi.fn().mockResolvedValue({
        availability: 'available',
        completeness: 'partial',
        observed_at: at,
        reason_code: 'source.health_history_limited',
        items: [
          {
            id: 'health_one',
            resource_id: resource,
            state: 'unknown',
            availability: 'available',
            completeness: 'partial',
            reason_code: 'source.partial',
            observed_at: at,
            synthetic: true,
          },
        ],
      }),
    };
    render(
      <LocaleProvider defaultLocale="en" storageKey="resource-history-test">
        <ProductProvider api={api} sourceId="source_demo">
          <ResourceMetricsPanel resourceId={resource} sourceId="source_demo" />
        </ProductProvider>
      </LocaleProvider>,
    );
    const table = await screen.findByRole('table', { name: 'Retained health observations' });
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(within(table).getByText('Unknown')).not.toBeNull();
    expect(screen.getByText('Unavailable')).not.toBeNull();
    expect(api.listHealthHistory.mock.calls[0]?.[0]).toMatchObject({
      resourceId: resource,
      sourceId: 'source_demo',
    });
  });
});
