import { ApiProblemError, ApiTransportError } from '@stackplore/api-client';
import {
  Bell,
  Boxes,
  ChevronDown,
  ChevronUp,
  Gauge,
  LayoutDashboard,
  RotateCw,
  Server,
} from '@stackplore/ui/icons';
import type {
  ProductAlertPage,
  ProductEnvironmentPage,
  ProductMetricHistoryResult,
  ProductMetricResult,
  ProductEventPage,
  ProductResourcePage,
  SourceSummary,
} from '@stackplore/api-client';
import {
  Children,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocale } from '../../i18n';
import { useOptionalAuthSnapshot } from '../auth/auth-context';
import { AuthStateError } from '../auth/auth-store';
import { useProductApi, useProductSource } from './product-context';
import { useProductStream } from './product-stream';
import {
  ProductState,
  dataAllowed,
  availabilityLabel,
  ProductStreamBadge,
  type ProductLoadState as LoadState,
  useExplorationView,
} from './exploration-ui';
import { TimeRangeControl } from './exploration-time';
import { timeQuery } from './product-api-common';
import type { MetricTrendRange } from './MetricTrend';
import { OverviewInsights } from './OverviewInsights';
import { DashboardLayout } from './DashboardLayout';
import { WorkspaceNavigation, WorkspaceShortcuts } from './WorkspaceNavigation';
const monitorItems = [
  { id: 'cpu', icon: Gauge },
  { id: 'memory', icon: Server },
  { id: 'restarts', icon: RotateCw },
  { id: 'receive', icon: ChevronDown },
  { id: 'send', icon: ChevronUp },
  { id: 'dashboard', icon: LayoutDashboard },
] as const;

export { ProductTopologyPage } from './ExplorationTopologyPage';
export { ProductLogsPage } from './ExplorationLogsPage';
export { ProductEventsPage } from './ExplorationEventsPage';
export { ProductResourcesPage, ProductSearchPage } from './ExplorationResourcesPage';
export { ProductResourceDetailPage } from './ExplorationResourceDetailPage';
export { ProductAlertsPage } from './ExplorationAlertsPage';
export {
  ProductAuditPage,
  ProductNotificationsPage,
  ProductSystemSettingsPage,
} from './ProductHistoryPages';
const MetricTrend = lazy(() =>
  import('./MetricTrend').then((module) => ({ default: module.MetricTrend })),
);
const sourceOptions = (sourceId?: string) => (sourceId === undefined ? {} : { sourceId });
export function ProductOverviewPage() {
  return <ProductWorkspacePage page="overview" />;
}
export function ProductMonitoringPage() {
  return <ProductWorkspacePage page="monitoring" />;
}
export function ProductInsightsPage() {
  return <ProductWorkspacePage page="insights" />;
}
type WorkspaceProps = { readonly page: 'overview' | 'monitoring' | 'insights' };
type WorkspaceData = {
  readonly alerts: ProductAlertPage | null;
  readonly environments: ProductEnvironmentPage | null;
  readonly history: {
    readonly data: ProductMetricHistoryResult;
    readonly range: MetricTrendRange;
  } | null;
  readonly metrics: ProductMetricResult | null;
  readonly sources: readonly SourceSummary[];
  readonly events: ProductEventPage | null;
  readonly resources: ProductResourcePage | null;
};

type WorkspaceLoadState =
  | LoadState<WorkspaceData>
  | { readonly kind: 'source-unavailable'; readonly sources: readonly SourceSummary[] };

function isWorkspaceAccessFailure(error: unknown) {
  const status =
    error instanceof ApiProblemError
      ? error.problem.status
      : error instanceof ApiTransportError
        ? error.status
        : null;
  return error instanceof AuthStateError || status === 401 || status === 403;
}

function ProductWorkspacePage({ page }: WorkspaceProps) {
  const auth = useOptionalAuthSnapshot();
  const accountKey =
    auth?.status === 'authenticated'
      ? JSON.stringify([auth.user.id, auth.user.role, auth.user.version, auth.user.enabled])
      : auth?.status;
  return <ScopedProductWorkspace key={accountKey} page={page} />;
}

function ScopedProductWorkspace({ page }: WorkspaceProps) {
  const api = useProductApi();
  const { selectSource, selectedSource } = useProductSource();
  const { formatDate, formatNumber, t } = useLocale();
  const stream = useProductStream('metrics', selectedSource);
  const view = useExplorationView();
  const from = view.read('from', 30);
  const to = view.read('to', 30);
  const selectedMinutes = Number(view.read('minutes'));
  const minutes = selectedMinutes === 360 || selectedMinutes === 1440 ? selectedMinutes : 60;
  const monitor = view.read('monitor') || 'cpu';
  const absoluteRange = useMemo(() => {
    if (from === '' || to === '') return undefined;
    try {
      timeQuery({ from, to }, 1);
      return { from, to };
    } catch {
      return undefined;
    }
  }, [from, to]);
  const sourceClock = useRef<number | null>(null);
  const [revision, setRevision] = useState(0);
  const activeRead = useRef(false);
  const refreshPending = useRef(false);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streamRevision = useRef(stream.revision);
  const firstSnapshot = useRef(true);
  const queueRefresh = useCallback(() => {
    if (refreshTimer.current !== null) return;
    refreshTimer.current = setTimeout(() => {
      refreshTimer.current = null;
      if (!refreshPending.current || activeRead.current) return;
      refreshPending.current = false;
      setRevision((current) => current + 1);
    }, 5000);
  }, []);
  useEffect(() => {
    sourceClock.current = null;
    firstSnapshot.current = true;
    refreshPending.current = false;
    return () => {
      if (refreshTimer.current !== null) clearTimeout(refreshTimer.current);
      refreshTimer.current = null;
      refreshPending.current = false;
    };
  }, [selectedSource]);
  useEffect(() => {
    if (stream.revision === streamRevision.current) return;
    const changes = stream.revision - streamRevision.current;
    streamRevision.current = stream.revision;
    const initial = firstSnapshot.current;
    firstSnapshot.current = false;
    // The initial snapshot describes the read already in progress. A replay
    // reset still invalidates it; later bursts share one bounded refresh.
    if (initial && changes === 1 && stream.status !== 'stale') return;
    refreshPending.current = true;
    queueRefresh();
  }, [stream.revision, stream.status, queueRefresh]);
  const selectTime = (value: number) => {
    const now = sourceClock.current ?? Date.now();
    view.write('minutes', String(value));
    view.write('from', new Date(now - value * 60000).toISOString());
    view.write('to', new Date(now).toISOString());
  };
  const scope = useMemo(
    () => ({ api, selectedSource, page, absoluteRange, minutes }),
    [api, selectedSource, page, absoluteRange, minutes],
  );
  const [load, setLoad] = useState<{
    readonly scope: typeof scope;
    readonly state: WorkspaceLoadState;
  } | null>(null);
  // A new selection must hide the previous result before its read effect starts.
  const state: WorkspaceLoadState = load?.scope === scope ? load.state : { kind: 'loading' };

  useEffect(() => {
    const controller = new AbortController();
    activeRead.current = true;
    setLoad((previous) =>
      previous?.scope === scope &&
      (previous.state.kind === 'ready' || previous.state.kind === 'source-unavailable')
        ? previous
        : null,
    );
    const read = async (): Promise<WorkspaceLoadState | undefined> => {
      const { api, selectedSource, page, absoluteRange, minutes } = scope;
      const resources =
        page === 'insights'
          ? api
              .listResources({
                signal: controller.signal,
                ...sourceOptions(selectedSource),
                limit: 100,
              })
              .catch(() => null)
          : Promise.resolve(null);
      const [sources, summary] = await Promise.all([
        api.listSources(controller.signal),
        Promise.all([
          page === 'monitoring'
            ? Promise.resolve(null)
            : api.listMetrics({ signal: controller.signal, ...sourceOptions(selectedSource) }),
          page === 'overview'
            ? api.listAlerts({ signal: controller.signal, ...sourceOptions(selectedSource) })
            : Promise.resolve(null),
          page === 'monitoring'
            ? Promise.resolve(null)
            : api.listEnvironments({ signal: controller.signal, ...sourceOptions(selectedSource) }),
        ]).then(
          (data) => ({ data }),
          (error: unknown) => ({ error }),
        ),
      ]);
      if (controller.signal.aborted) return;
      const source =
        selectedSource === undefined
          ? sources[0]
          : sources.find((item) => item.id === selectedSource);
      if ('error' in summary && isWorkspaceAccessFailure(summary.error)) throw summary.error;
      if (selectedSource !== undefined && source === undefined) {
        sourceClock.current = null;
        return { kind: 'source-unavailable', sources };
      }
      if ('error' in summary) throw summary.error;
      const [metrics, alerts, environments] = summary.data;
      const observed = source?.synthetic === true ? Date.parse(source.observed_at) : Number.NaN;
      sourceClock.current = Number.isFinite(observed) ? observed + 1 : null;
      const now = sourceClock.current ?? Date.now();
      const range = absoluteRange ?? {
        from: new Date(now - minutes * 60000).toISOString(),
        to: new Date(now).toISOString(),
      };
      const [history, events, resourcePage] = await Promise.all([
        page === 'monitoring'
          ? api.listMetricHistory({
              signal: controller.signal,
              ...sourceOptions(selectedSource),
              ...range,
            })
          : Promise.resolve(null),
        page === 'insights'
          ? api
              .listEvents({
                signal: controller.signal,
                ...sourceOptions(selectedSource),
                ...range,
                limit: 10,
              })
              .catch(() => null)
          : Promise.resolve(null),
        resources,
      ]);
      return {
        kind: 'ready',
        data: {
          sources,
          metrics,
          alerts,
          environments,
          history: history === null ? null : { data: history, range },
          events,
          resources: resourcePage,
        },
      };
    };
    void read()
      .then(
        (next) => {
          if (next === undefined || controller.signal.aborted) return;
          setLoad({ scope, state: next });
        },
        () => {
          if (controller.signal.aborted) return;
          setLoad({ scope, state: { kind: 'error' } });
        },
      )
      .finally(() => {
        if (controller.signal.aborted) return;
        activeRead.current = false;
        if (refreshPending.current) queueRefresh();
      });
    return () => {
      controller.abort();
    };
  }, [scope, revision, queueRefresh]);

  const history = state.kind === 'ready' ? state.data.history : null;
  const sourceChoices =
    state.kind === 'ready'
      ? state.data.sources
      : state.kind === 'source-unavailable'
        ? state.sources
        : [];
  const sourceUnavailable = state.kind === 'source-unavailable';
  const showSourcePicker =
    state.kind === 'ready' || (sourceUnavailable && sourceChoices.length > 0);
  const pickerValue = sourceUnavailable ? '' : (selectedSource ?? sourceChoices[0]?.id ?? '');
  return (
    <div className="route-page product-page" data-workspace={page}>
      <header className="route-page__header">
        <p className="route-page__eyebrow">{t('route.overview.eyebrow')}</p>
        <h1>{t(`route.${page}.title`)}</h1>
        <p>{t(`route.${page}.description`)}</p>
        <ProductStreamBadge status={stream.status} />
      </header>
      <WorkspaceNavigation current={page} />
      {state.kind === 'loading' ? <ProductState text={t('product.loading')} /> : null}
      {state.kind === 'error' ? (
        <ProductState
          text={t('product.error')}
          onRetry={() => {
            setRevision((current) => current + 1);
          }}
        />
      ) : null}
      {state.kind === 'source-unavailable' ? (
        <ProductState text={t('product.source.unavailableSelection')} />
      ) : null}
      {showSourcePicker ? (
        <div className="workspace-controls">
          <label className="product-source-select">
            <span className="workspace-control-label">
              <Boxes aria-hidden="true" />
              {t('product.source.label')}
            </span>
            <select
              onChange={(event) => {
                selectSource(event.target.value);
              }}
              value={pickerValue}
            >
              {sourceUnavailable ? (
                <option value="" disabled>
                  {t('product.source.choose')}
                </option>
              ) : null}
              {sourceChoices.map((source) => (
                <option key={source.id} value={source.id}>
                  {source.name}
                </option>
              ))}
            </select>
          </label>
          {page === 'monitoring' && state.kind === 'ready' ? (
            <TimeRangeControl minutes={minutes} select={selectTime} />
          ) : null}
        </div>
      ) : null}
      {state.kind === 'ready' ? (
        <>
          {page === 'overview' &&
          state.data.alerts !== null &&
          state.data.environments !== null &&
          state.data.metrics !== null ? (
            <MetricSummary
              alerts={state.data.alerts}
              environments={state.data.environments}
              metrics={state.data.metrics}
              formatNumber={formatNumber}
              t={t}
            />
          ) : null}
          {page === 'overview' ? <WorkspaceShortcuts /> : null}
          {page === 'monitoring' && history !== null ? (
            <>
              <nav className="workspace-navigation" aria-label={t('workspace.metrics')}>
                {monitorItems.map(({ id, icon: Icon }) => (
                  <a
                    key={id}
                    href={monitorHref(view.search, selectedSource, id)}
                    aria-current={monitor === id ? 'page' : undefined}
                  >
                    <Icon aria-hidden="true" />
                    {t(`workspace.metric.${id}`)}
                  </a>
                ))}
              </nav>
              <Suspense fallback={<ProductState text={t('product.loading')} />}>
                <MonitoringPanels mode={monitor}>
                  <MetricTrend
                    formatDate={formatDate}
                    formatNumber={formatNumber}
                    history={history.data}
                    metric="cpu.usage.cores"
                    title={t('product.trend.cpu')}
                    unit={t('product.metric.cores')}
                    t={t}
                    range={history.range}
                  />
                  <MetricTrend
                    divisor={1024 * 1024}
                    formatDate={formatDate}
                    formatNumber={formatNumber}
                    history={history.data}
                    metric="memory.usage.bytes"
                    title={t('product.trend.memory')}
                    unit={t('product.metric.mib')}
                    t={t}
                    range={history.range}
                  />
                  {(
                    [
                      'restart.count',
                      'network.receive.bytes_total',
                      'network.send.bytes_total',
                    ] as const
                  ).map((metric) => (
                    <MetricTrend
                      key={metric}
                      formatDate={formatDate}
                      formatNumber={formatNumber}
                      history={history.data}
                      metric={metric}
                      title={t(
                        metric === 'restart.count'
                          ? 'insight.restarts'
                          : metric === 'network.receive.bytes_total'
                            ? 'insight.receive'
                            : 'insight.send',
                      )}
                      unit={t(metric === 'restart.count' ? 'insight.count' : 'insight.bytes')}
                      t={t}
                      range={history.range}
                    />
                  ))}
                </MonitoringPanels>
              </Suspense>
            </>
          ) : null}
          {page === 'insights' &&
          state.data.environments !== null &&
          state.data.metrics !== null ? (
            <OverviewInsights
              environments={state.data.environments}
              events={state.data.events}
              metrics={state.data.metrics}
              resources={state.data.resources}
              {...(selectedSource === undefined ? {} : { source: selectedSource })}
            />
          ) : null}
          {page === 'overview' ? (
            <div className="source-grid">
              {state.data.sources
                .filter((source) => source.id === (selectedSource ?? state.data.sources[0]?.id))
                .map((source) => (
                  <article className="source-card" key={source.id}>
                    <div className="source-card__heading">
                      <h2>{source.name}</h2>
                      <div>
                        <span>{source.synthetic ? t('product.demoBadge') : source.provider}</span>
                        <span className={`source-state source-state--${source.availability}`}>
                          {availabilityLabel(source.availability, t)}
                        </span>
                      </div>
                    </div>
                    <p>
                      {dataAllowed(source.availability)
                        ? t('product.resourcesCount', { count: source.resource_count })
                        : t('explore.count.unavailable')}
                    </p>
                    {source.completeness === 'partial' ? (
                      <p role="status">{t('explore.count.partial')}</p>
                    ) : null}
                    {dataAllowed(source.availability) ? (
                      <dl className="health-grid">
                        <HealthCount
                          label={t('product.health.healthy')}
                          value={source.health.healthy}
                          tone="healthy"
                        />
                        <HealthCount
                          label={t('product.health.degraded')}
                          value={source.health.degraded}
                          tone="degraded"
                        />
                        <HealthCount
                          label={t('product.health.unhealthy')}
                          value={source.health.unhealthy}
                          tone="unhealthy"
                        />
                        <HealthCount
                          label={t('product.health.unknown')}
                          value={source.health.unknown}
                          tone="unknown"
                        />
                      </dl>
                    ) : null}
                  </article>
                ))}
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function MonitoringPanels({
  children,
  mode,
}: {
  readonly children: ReactNode;
  readonly mode: string;
}) {
  const panels = Children.toArray(children);
  if (mode === 'dashboard') return <DashboardLayout>{children}</DashboardLayout>;
  const index = ['cpu', 'memory', 'restarts', 'receive', 'send'].indexOf(mode);
  return <div className="monitoring-panel">{panels[index < 0 ? 0 : index]}</div>;
}

function monitorHref(search: string, source: string | undefined, mode: string) {
  const current = new URLSearchParams(search);
  const parameters = new URLSearchParams({ monitor: mode });
  for (const key of ['minutes', 'from', 'to']) {
    const value = current.get(key);
    if (value !== null) parameters.set(key, value);
  }
  if (source !== undefined) parameters.set('source', source);
  return `/monitoring?${parameters.toString()}`;
}

function HealthCount({
  label,
  tone,
  value,
}: {
  readonly label: string;
  readonly tone: string;
  readonly value: number;
}) {
  return (
    <div className={`health-count health-count--${tone}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function MetricSummary({
  alerts,
  environments,
  formatNumber,
  metrics,
  t,
}: {
  readonly alerts: ProductAlertPage;
  readonly environments: ProductEnvironmentPage;
  readonly formatNumber: ReturnType<typeof useLocale>['formatNumber'];
  readonly metrics: ProductMetricResult;
  readonly t: ReturnType<typeof useLocale>['t'];
}) {
  const unavailable = t('product.source.unavailable');
  const sum = (name: string) => {
    if (!dataAllowed(metrics.availability)) return null;
    const samples = metrics.items.filter((sample) => sample.name === name);
    return samples.length === 0 ? null : samples.reduce((total, sample) => total + sample.value, 0);
  };
  const formatMetric = (name: string, divisor = 1, unit?: string, maximumFractionDigits = 0) => {
    const total = sum(name);
    if (total === null)
      return dataAllowed(metrics.availability)
        ? unavailable
        : availabilityLabel(metrics.availability, t);
    const value = formatNumber(total / divisor, { maximumFractionDigits });
    return unit === undefined ? value : `${value} ${unit}`;
  };
  const values = [
    {
      icon: Boxes,
      label: t('product.metric.environments'),
      value: dataAllowed(environments.availability)
        ? formatNumber(environments.items.length)
        : availabilityLabel(environments.availability, t),
    },
    {
      icon: Gauge,
      label: t('product.metric.cpu'),
      value: formatMetric('cpu.usage.cores', 1, t('product.metric.cores'), 2),
    },
    {
      icon: Server,
      label: t('product.metric.memory'),
      value: formatMetric('memory.usage.bytes', 1024 * 1024, t('product.metric.mib')),
    },
    { icon: RotateCw, label: t('product.metric.restarts'), value: formatMetric('restart.count') },
    {
      icon: Bell,
      label: t('product.metric.activeAlerts'),
      value: `${alerts.page.has_more ? '≥ ' : ''}${formatNumber(alerts.items.filter((alert) => alert.state !== 'resolved').length)}`,
    },
  ];
  return (
    <section className="metric-summary" aria-label={t('product.metric.label')}>
      {metrics.availability === 'stale' ||
      metrics.completeness === 'partial' ||
      environments.availability === 'stale' ||
      environments.completeness === 'partial' ||
      environments.page.has_more ||
      alerts.page.has_more ? (
        <p role="status">
          {metrics.availability === 'stale' || environments.availability === 'stale'
            ? t('product.source.stale')
            : null}{' '}
          {metrics.completeness === 'partial' ||
          environments.completeness === 'partial' ||
          environments.page.has_more ||
          alerts.page.has_more
            ? t('product.observation.partial')
            : null}
        </p>
      ) : null}
      {values.map(({ icon: Icon, label, value }) => (
        <div key={label}>
          <span className="metric-summary__label">
            <Icon aria-hidden="true" />
            {label}
          </span>
          <strong>{value}</strong>
        </div>
      ))}
    </section>
  );
}
