import type { ProductMetricHistoryResult } from '@stackplore/api-client';
import { TechnicalText } from '@stackplore/ui';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Gauge,
  Server,
  type LucideIcon,
} from '@stackplore/ui/icons';
import { useMemo, type ReactNode } from 'react';
import type { useLocale } from '../../i18n';
import { dataAllowed, availabilityLabel } from './exploration-ui';
import type { TrendPoint } from './chart-series';
import { MetricTrendPlot } from './MetricTrendPlot';
import { plainPanelOptions, type PanelOptions } from './panel-options';
import { PanelVisual } from './PanelVisual';
import { timestampMicros } from './product-api-common';
import './metric-trend.css';

const metricIcons: Partial<
  Record<ProductMetricHistoryResult['items'][number]['name'], LucideIcon>
> = {
  'cpu.usage.cores': Gauge,
  'memory.usage.bytes': Server,
  'network.receive.bytes_total': ChevronDown,
  'network.send.bytes_total': ChevronUp,
};

export interface MetricTrendRange {
  readonly from: string;
  readonly to: string;
}

const unnamed: ReadonlyMap<string, string> = new Map();

export interface MetricTrendProps {
  readonly action?: ReactNode;
  readonly divisor?: number;
  readonly formatDate: ReturnType<typeof useLocale>['formatDate'];
  readonly formatNumber: ReturnType<typeof useLocale>['formatNumber'];
  readonly history: ProductMetricHistoryResult;
  readonly metric: ProductMetricHistoryResult['items'][number]['name'];
  readonly t: ReturnType<typeof useLocale>['t'];
  readonly title: string;
  readonly unit: string;
  readonly range: MetricTrendRange;
  readonly names?: ReadonlyMap<string, string>;
  readonly options?: PanelOptions;
}

export function MetricTrend({
  action,
  divisor = 1,
  formatDate,
  formatNumber,
  history,
  metric,
  names = unnamed,
  options = plainPanelOptions,
  t,
  title: defaultTitle,
  unit,
  range,
}: MetricTrendProps) {
  const title = options.title.trim() === '' ? defaultTitle : options.title;
  const start = timestampMicros(range.from);
  const end = timestampMicros(range.to);
  const points = useMemo(
    () =>
      (dataAllowed(history.availability) ? history.items : [])
        .filter((sample) => sample.name === metric)
        .map((sample): TrendPoint => ({
          time: timestampMicros(sample.sampled_at),
          interval: BigInt(sample.interval_seconds) * 1_000_000n,
          timestamp: sample.sampled_at,
          value: sample.value / divisor,
          resourceId: sample.resource_id,
          id: sample.id,
        }))
        .filter((point) => point.time >= start && point.time < end)
        .sort(
          (left, right) =>
            Number(left.time - right.time) ||
            left.resourceId.localeCompare(right.resourceId) ||
            left.id.localeCompare(right.id),
        ),
    [divisor, end, history, metric, start],
  );
  const seriesCount = new Set(points.map((point) => point.resourceId)).size;
  const latest = points.at(-1);
  const MetricIcon = metricIcons[metric] ?? Activity;
  const unitFor = (value: number) =>
    metric === 'cpu.usage.cores' && value === 1 ? t('trend.core') : unit;
  const formatValue = (value: number) =>
    `${formatNumber(
      value,
      options.decimals === null
        ? { maximumSignificantDigits: Number.isInteger(value) ? 16 : 8 }
        : { minimumFractionDigits: options.decimals, maximumFractionDigits: options.decimals },
    )} ${unitFor(value)}`;
  const formatReading = (value: number) =>
    options.decimals === null
      ? `${formatNumber(value, value >= 10_000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: value < 10 ? 2 : 1 })} ${unitFor(value)}`
      : formatValue(value);
  const timePlot = options.visual === 'timeseries' || options.visual === 'bars';
  return (
    <section className="trend-card" data-surface={options.surface} data-metric={metric}>
      <header>
        <div className="trend-card-heading">
          <span className="trend-card-icon">
            <MetricIcon size={17} aria-hidden="true" />
          </span>
          <div>
            <h2>{title}</h2>
            {dataAllowed(history.availability) ? null : (
              <p>{availabilityLabel(history.availability, t)}</p>
            )}
            <div className="trend-states">
              {history.availability === 'stale' ? <p>{t('product.source.stale')}</p> : null}
              {history.completeness === 'partial' ? (
                <p>{t('product.observation.partial')}</p>
              ) : null}
            </div>
          </div>
        </div>
        <div className="trend-summary" data-value={seriesCount === 1 || undefined}>
          {latest === undefined ? (
            <p>{t('product.trend.empty')}</p>
          ) : seriesCount === 1 ? (
            <>
              <p>{t('trend.latest')}</p>
              <strong>{formatValue(latest.value)}</strong>
            </>
          ) : (
            <strong>{t('trend.seriesCount', { count: seriesCount })}</strong>
          )}
        </div>
        {action}
      </header>
      {points.length === 0 ? null : timePlot ? (
        <MetricTrendPlot
          points={points}
          range={range}
          start={start}
          end={end}
          title={title}
          unitFor={unitFor}
          formatDate={formatDate}
          formatNumber={formatNumber}
          formatValue={formatValue}
          names={names}
          options={options}
          t={t}
        />
      ) : (
        <PanelVisual
          points={points}
          title={title}
          formatDate={formatDate}
          formatNumber={formatNumber}
          formatValue={formatReading}
          names={names}
          options={options}
          t={t}
        />
      )}
      <details className="trend-data">
        <summary>{t('product.trend.table')}</summary>
        <p>{t('trend.perResource')}</p>
        <div
          className="trend-table-wrap ui-focus-ring"
          tabIndex={0}
          role="region"
          aria-label={t('product.trend.table')}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{t('trend.resource')}</th>
                <th scope="col" aria-sort="ascending">
                  {t('product.trend.time')}
                </th>
                <th scope="col">{t('product.trend.value')}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.id}>
                  <td>
                    {names.has(point.resourceId) ? <bdi>{names.get(point.resourceId)} </bdi> : null}
                    <TechnicalText>{point.resourceId}</TechnicalText>
                  </td>
                  <td>
                    <time dateTime={point.timestamp}>
                      {formatDate(Date.parse(point.timestamp), {
                        dateStyle: 'short',
                        timeStyle: 'medium',
                      })}
                    </time>
                  </td>
                  <td>
                    <data value={point.value} title={String(point.value)}>
                      {formatValue(point.value)}
                    </data>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
