import type { ProductMetricHistoryResult } from '@stackplore/api-client';
import { TechnicalText } from '@stackplore/ui';
import { useMemo } from 'react';
import type { useLocale } from '../../i18n';
import { dataAllowed, availabilityLabel } from './exploration-ui';
import { timestampMicros } from './product-api-common';

export interface MetricTrendRange {
  readonly from: string;
  readonly to: string;
}

interface TrendPoint {
  readonly time: bigint;
  readonly interval: bigint;
  readonly timestamp: string;
  readonly value: number;
  readonly resourceId: string;
  readonly id: string;
}

const seriesStyle = (resourceId: string) => {
  let hash = 2166136261;
  for (const character of resourceId)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return {
    color: `var(--sp-chart-${String((hash % 6) + 1)})`,
    dash: ['', '7 3', '2 3'][Math.floor(hash / 6) % 3],
  };
};

function coverageSegments(series: readonly TrendPoint[]) {
  const segments: [TrendPoint, ...TrendPoint[]][] = [];
  for (const point of series) {
    const segment = segments.at(-1);
    const previous = segment?.at(-1);
    // A sample interval describes the period ending at its observation time.
    if (
      segment !== undefined &&
      previous !== undefined &&
      point.time > previous.time &&
      point.time - previous.time <= point.interval
    ) {
      segment.push(point);
    } else {
      segments.push([point]);
    }
  }
  return segments;
}

export function MetricTrend({
  divisor = 1,
  formatDate,
  formatNumber,
  history,
  metric,
  t,
  title,
  unit,
  range,
}: {
  readonly divisor?: number;
  readonly formatDate: ReturnType<typeof useLocale>['formatDate'];
  readonly formatNumber: ReturnType<typeof useLocale>['formatNumber'];
  readonly history: ProductMetricHistoryResult;
  readonly metric: ProductMetricHistoryResult['items'][number]['name'];
  readonly t: ReturnType<typeof useLocale>['t'];
  readonly title: string;
  readonly unit: string;
  readonly range: MetricTrendRange;
}) {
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
  const byResource = new Map<string, TrendPoint[]>();
  for (const point of points) {
    const series = byResource.get(point.resourceId) ?? [];
    series.push(point);
    byResource.set(point.resourceId, series);
  }
  const maximum = Math.max(1, ...points.map((point) => point.value));
  const x = (time: bigint) => (Number(time - start) / Number(end - start)) * 320;
  const y = (value: number) => 88 - (value / maximum) * 80;
  const latest = points.at(-1);
  return (
    <section className="trend-card">
      <header>
        <div>
          <h2>{title}</h2>
          <p>
            {dataAllowed(history.availability)
              ? t('trend.requestedWindow')
              : availabilityLabel(history.availability, t)}
          </p>
          {history.availability === 'stale' ? <p>{t('product.source.stale')}</p> : null}
          {history.completeness === 'partial' ? <p>{t('product.observation.partial')}</p> : null}
        </div>
        <strong>
          {latest === undefined
            ? t('product.trend.empty')
            : byResource.size === 1
              ? `${formatNumber(latest.value, { maximumFractionDigits: 2 })} ${unit}`
              : t('trend.seriesCount', { count: byResource.size })}
        </strong>
      </header>
      {points.length === 0 ? null : (
        <>
          <p>{t('trend.perResource')}</p>
          <svg viewBox="0 0 320 96" role="img" aria-label={title} preserveAspectRatio="none">
            <title>{title}</title>
            <line x1="0" x2="320" y1="88" y2="88" />
            {[...byResource].map(([resourceId, series]) => {
              const style = seriesStyle(resourceId);
              return (
                <g key={resourceId} data-resource-id={resourceId} style={{ color: style.color }}>
                  <title>{resourceId}</title>
                  {coverageSegments(series).map(([first, ...rest]) => {
                    if (rest.length === 0) {
                      return (
                        <circle
                          key={first.id}
                          cx={x(first.time)}
                          cy={y(first.value)}
                          r="2"
                          fill="currentColor"
                        />
                      );
                    }
                    return (
                      <polyline
                        key={first.id}
                        strokeDasharray={style.dash}
                        vectorEffect="non-scaling-stroke"
                        points={[first, ...rest]
                          .map(
                            (point) => `${x(point.time).toFixed(2)},${y(point.value).toFixed(2)}`,
                          )
                          .join(' ')}
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
          <div className="trend-time-axis" dir="ltr">
            {[range.from, range.to].map((boundary) => (
              <time key={boundary} dateTime={boundary} dir="auto" title={boundary}>
                {formatDate(Date.parse(boundary), { dateStyle: 'short', timeStyle: 'medium' })}
              </time>
            ))}
          </div>
          <ul className="trend-legend" aria-label={t('trend.resource')}>
            {[...byResource.keys()].sort().map((resourceId) => (
              <li key={resourceId}>
                <svg
                  viewBox="0 0 24 8"
                  aria-hidden="true"
                  style={{ color: seriesStyle(resourceId).color }}
                >
                  <polyline points="0,4 24,4" strokeDasharray={seriesStyle(resourceId).dash} />
                </svg>
                <TechnicalText>{resourceId}</TechnicalText>
              </li>
            ))}
          </ul>
        </>
      )}
      <details>
        <summary>{t('product.trend.table')}</summary>
        <div className="trend-table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('trend.resource')}</th>
                <th scope="col">{t('product.trend.time')}</th>
                <th scope="col">{t('product.trend.value')}</th>
              </tr>
            </thead>
            <tbody>
              {points.map((point) => (
                <tr key={point.id}>
                  <td>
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
                  <td>{`${formatNumber(point.value, { maximumFractionDigits: 2 })} ${unit}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
