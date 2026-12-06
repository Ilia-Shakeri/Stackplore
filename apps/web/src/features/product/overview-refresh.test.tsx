import type {
  ProductMetricHistoryResult,
  ProductMetricResult,
  SourceSummary,
} from '@stackplore/api-client';
import { ApiProblemError } from '@stackplore/api-client';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleProvider, translateText } from '../../i18n';
import { createAuthenticatedAuthStore } from '../../test/auth';
import { AuthProvider } from '../auth/auth-context';
import { ProductMonitoringPage, ProductOverviewPage } from './ProductPages';
import { createProductApi, type ProductApi } from './product-api';
import { ProductProvider } from './product-context';

vi.mock('./MetricTrend', () => ({ MetricTrend: () => null }));
const at = '2026-08-16T08:00:00Z';
const observation = {
  availability: 'available',
  completeness: 'complete',
  observed_at: at,
} as const;
const metrics: ProductMetricResult = { ...observation, items: [] };
const history: ProductMetricHistoryResult = { ...observation, items: [] };
const sources: readonly SourceSummary[] = [
  {
    ...observation,
    id: 'source_demo',
    provider: 'demo',
    name: 'Demo',
    synthetic: true,
    resource_count: 0,
    health: { healthy: 0, degraded: 0, unhealthy: 0, unknown: 0 },
  },
  {
    ...observation,
    id: 'source_docker',
    provider: 'docker',
    name: 'Docker',
    synthetic: false,
    resource_count: 0,
    health: { healthy: 0, degraded: 0, unhealthy: 0, unknown: 0 },
  },
];
class Stream extends EventTarget {
  static latest: Stream;
  close = vi.fn();
  constructor() {
    super();
    Stream.latest = this;
  }
}
function fixture() {
  const api = {
    ...createProductApi({
      request: () => Promise.reject(new Error('Unexpected overview request.')),
    }),
    listSources: vi.fn<ProductApi['listSources']>().mockResolvedValue(sources),
    listMetrics: vi.fn<ProductApi['listMetrics']>().mockResolvedValue(metrics),
    listMetricHistory: vi.fn<ProductApi['listMetricHistory']>().mockResolvedValue(history),
    listAlerts: vi
      .fn<ProductApi['listAlerts']>()
      .mockResolvedValue({ items: [], page: { limit: 100, has_more: false } }),
    listEnvironments: vi
      .fn<ProductApi['listEnvironments']>()
      .mockResolvedValue({ ...observation, items: [], page: { limit: 100, has_more: false } }),
    listEvents: vi
      .fn<ProductApi['listEvents']>()
      .mockResolvedValue({ ...observation, items: [], page: { limit: 10, has_more: false } }),
    listResources: vi
      .fn<ProductApi['listResources']>()
      .mockResolvedValue({ ...observation, items: [], page: { limit: 100, has_more: false } }),
  };
  return api;
}
function deferred<Value>() {
  let resolve!: (value: Value) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<Value>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function mount(
  api: ProductApi,
  sourceId = 'source_demo',
  monitoring = false,
  locale: 'en' | 'fa' = 'en',
) {
  return (
    <LocaleProvider defaultLocale={locale} storageKey="overview-refresh-test">
      <ProductProvider api={api} sourceId={sourceId} onSourceChange={() => {}}>
        {monitoring ? <ProductMonitoringPage /> : <ProductOverviewPage />}
      </ProductProvider>
    </LocaleProvider>
  );
}
async function settle() {
  await act(async () => {
    await Promise.resolve();
  });
}
function setup() {
  vi.useFakeTimers();
  vi.stubGlobal('EventSource', Stream);
}
function setupDashboard() {
  setup();
  window.history.replaceState(null, '', '/monitoring?monitor=dashboard');
}
async function refreshMetrics() {
  act(() => {
    Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
  });
  act(() => {
    Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
  });
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  await settle();
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('overview bounded refresh', () => {
  it('loads one summary batch without history and coalesces later stream bursts', async () => {
    setup();
    const api = fixture();
    const { unmount } = render(mount(api));
    await settle();
    expect(screen.getByRole('region', { name: 'Current source metrics' })).not.toBeNull();
    expect(api.listSources).toHaveBeenCalledTimes(1);
    expect(api.listMetrics).toHaveBeenCalledTimes(1);
    expect(api.listMetricHistory).not.toHaveBeenCalled();
    expect(api.listEvents).not.toHaveBeenCalled();
    expect(screen.queryByRole('combobox', { name: 'Time range' })).toBeNull();
    act(() => {
      Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
      vi.advanceTimersByTime(5000);
    });
    await settle();
    expect(api.listMetrics).toHaveBeenCalledTimes(1);
    act(() => {
      for (let index = 0; index < 100; index++)
        Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
    });
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(api.listMetrics).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    await settle();
    expect(api.listMetrics).toHaveBeenCalledTimes(2);
    expect(api.listSources).toHaveBeenCalledTimes(2);
    expect(api.listMetricHistory).not.toHaveBeenCalled();
    act(() => {
      Stream.latest.dispatchEvent(new Event('stream.reset.v1'));
    });
    unmount();
    expect(Stream.latest.close).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('lets an active read settle before one queued stream refresh', async () => {
    setup();
    const api = fixture();
    const slow = deferred<ProductMetricResult>();
    api.listMetrics.mockImplementationOnce(() => slow.promise);
    render(mount(api));
    const signal = api.listMetrics.mock.calls[0]?.[0]?.signal;
    act(() => {
      Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
    });
    act(() => {
      for (let index = 0; index < 3; index++)
        Stream.latest.dispatchEvent(new Event('metrics.snapshot.v1'));
      vi.advanceTimersByTime(5000);
    });
    expect(api.listMetrics).toHaveBeenCalledTimes(1);
    expect(signal?.aborted).toBe(false);
    await act(async () => {
      slow.resolve(metrics);
      await Promise.resolve();
    });
    expect(screen.getByRole('region', { name: 'Current source metrics' })).not.toBeNull();
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(api.listMetrics).toHaveBeenCalledTimes(1);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    await settle();
    expect(api.listMetrics).toHaveBeenCalledTimes(2);
  });

  it('does not let a canceled old source failure replace a loaded new source', async () => {
    setup();
    const api = fixture();
    const old = deferred<ProductMetricResult>();
    api.listMetrics.mockImplementationOnce(() => old.promise);
    const view = render(mount(api));
    await settle();
    const signal = api.listMetrics.mock.calls[0]?.[0]?.signal;
    view.rerender(mount(api, 'source_docker'));
    await settle();
    expect(signal?.aborted).toBe(true);
    expect(screen.getByRole('region', { name: 'Current source metrics' })).not.toBeNull();
    await act(async () => {
      old.reject(new Error('Late canceled read failed.'));
      await Promise.resolve();
    });
    expect(screen.queryByText('Data could not load. Try again.')).toBeNull();
    expect(screen.getByRole('region', { name: 'Current source metrics' })).not.toBeNull();
  });

  it('changes a correlated time range with one batch and the same trusted fixture clock', async () => {
    setup();
    const api = fixture();
    render(mount(api, 'source_demo', true));
    await settle();
    fireEvent.change(screen.getByRole('combobox', { name: 'Time range' }), {
      target: { value: '360' },
    });
    await settle();
    expect(api.listMetricHistory).toHaveBeenCalledTimes(2);
    expect(api.listMetricHistory.mock.calls[1]?.[0]).toMatchObject({
      from: '2026-08-16T02:00:00.001Z',
      to: '2026-08-16T08:00:00.001Z',
    });
    expect(api.listEvents).not.toHaveBeenCalled();
  });
});

describe('dashboard refresh scope', () => {
  it.each(['en', 'fa'] as const)('keeps the editor and keyboard focus in %s', async (locale) => {
    setupDashboard();
    const api = fixture();
    const delayed = deferred<ProductMetricHistoryResult>();
    api.listMetricHistory
      .mockResolvedValueOnce(history)
      .mockImplementationOnce(() => delayed.promise);
    render(mount(api, 'source_demo', true, locale));
    await settle();

    const name = translateText(locale, 'dashboard.title');
    const dashboard = screen.getByRole('region', { name });
    const summary = within(dashboard).getByText(translateText(locale, 'dashboard.customize'));
    fireEvent.click(summary);
    const editor = summary.closest('details');
    expect(editor?.open).toBe(true);
    const reset = within(dashboard).getByRole('button', {
      name: translateText(locale, 'dashboard.reset'),
    });
    reset.focus();
    expect(document.activeElement).toBe(reset);

    await refreshMetrics();
    expect(api.listMetricHistory).toHaveBeenCalledTimes(2);
    expect(editor?.isConnected).toBe(true);
    expect(editor?.open).toBe(true);
    expect(document.activeElement).toBe(reset);

    await act(async () => {
      delayed.resolve(history);
      await delayed.promise;
    });
    expect(screen.getByRole('region', { name })).toBe(dashboard);
    expect(editor?.open).toBe(true);
    expect(document.activeElement).toBe(reset);
  });

  it.each(['source', 'time range', 'account'] as const)(
    'clears the old dashboard when the %s changes during a refresh',
    async (change) => {
      setupDashboard();
      const api = fixture();
      const previous = deferred<ProductMetricHistoryResult>();
      const next = deferred<ProductMetricHistoryResult>();
      api.listMetricHistory
        .mockResolvedValueOnce(history)
        .mockImplementationOnce(() => previous.promise)
        .mockImplementationOnce(() => next.promise);
      const admin = createAuthenticatedAuthStore('administrator');
      const viewer = createAuthenticatedAuthStore('viewer');
      const tree = (store = admin, source = 'source_demo') => (
        <AuthProvider store={store}>{mount(api, source, true)}</AuthProvider>
      );
      const view = render(tree());
      await settle();
      const name = 'Monitoring dashboard';
      const oldDashboard = screen.getByRole('region', { name });
      const oldStream = Stream.latest;
      await refreshMetrics();
      const oldSignal = api.listMetricHistory.mock.calls[1]?.[0]?.signal;

      if (change === 'source') view.rerender(tree(admin, 'source_docker'));
      if (change === 'account') {
        view.rerender(tree(viewer));
        expect(oldStream.close).toHaveBeenCalledOnce();
      }
      if (change === 'time range') {
        fireEvent.change(screen.getByRole('combobox', { name: 'Time range' }), {
          target: { value: '360' },
        });
      }

      await settle();
      expect(api.listMetricHistory).toHaveBeenCalledTimes(3);
      expect(oldSignal?.aborted).toBe(true);
      expect(oldDashboard.isConnected).toBe(false);
      expect(screen.queryByRole('region', { name })).toBeNull();

      await act(async () => {
        previous.resolve(history);
        await previous.promise;
      });
      expect(screen.queryByRole('region', { name })).toBeNull();
      await act(async () => {
        next.resolve(history);
        await next.promise;
      });
      expect(screen.getByRole('region', { name })).not.toBe(oldDashboard);
    },
  );

  it('clears retained dashboard data when the refresh loses permission', async () => {
    setupDashboard();
    const api = fixture();
    api.listMetricHistory.mockResolvedValueOnce(history).mockRejectedValueOnce(
      new ApiProblemError({
        type: 'urn:stackplore:problem:permission_denied',
        title: 'Permission denied',
        code: 'permission_denied',
        status: 403,
        request_id: 'req_dashboard_denied',
      }),
    );
    render(mount(api, 'source_demo', true));
    await settle();
    expect(screen.getByRole('region', { name: 'Monitoring dashboard' })).not.toBeNull();
    await refreshMetrics();
    expect(screen.queryByRole('region', { name: 'Monitoring dashboard' })).toBeNull();
    expect(screen.getByText('Data could not load. Try again.')).not.toBeNull();
  });
});
