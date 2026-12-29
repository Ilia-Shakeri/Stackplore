import type { ProductMetricResult, SourceSummary } from '@stackplore/api-client';
import { Info } from '@stackplore/ui/icons';
import { useState, type CSSProperties } from 'react';

import { useLocale } from '../../i18n';
import { axisMaximum, compactResource } from './chart-series';
import { ColumnChart, DialGauge, DonutChart } from './ChartMarks';
import { availabilityLabel, dataAllowed } from './exploration-ui';
import { useResourceNames } from './use-resource-names';

const mebibyte = 1024 * 1024;
const healthStates = ['healthy', 'degraded', 'unhealthy', 'unknown'] as const;
const shareSlices = 5;
const loadColumns = 9;

function valuesFor(metrics: ProductMetricResult, name: string) {
  const values = new Map<string, number>();
  if (!dataAllowed(metrics.availability)) return values;
  for (const sample of metrics.items)
    if (sample.name === name) values.set(sample.resource_id, sample.value);
  return values;
}

export function HealthCard({ source }: { readonly source: SourceSummary }) {
  const { formatNumber, t } = useLocale();
  const total = healthStates.reduce((sum, state) => sum + source.health[state], 0);
  const share = total === 0 ? 0 : source.health.healthy / total;
  return (
    <article className="source-card health-card">
      <div className="source-card__heading">
        <h2>{source.name}</h2>
        <div>
          <span>{source.synthetic ? t('product.demoBadge') : source.provider}</span>
          <span className={`source-state source-state--${source.availability}`}>
            {availabilityLabel(source.availability, t)}
          </span>
        </div>
      </div>
      {dataAllowed(source.availability) && total > 0 ? (
        <DialGauge fraction={share}>
          <strong>{formatNumber(share, { style: 'percent', maximumFractionDigits: 0 })}</strong>
          <span title={t('board.info')}>{t('board.healthy')}</span>
        </DialGauge>
      ) : null}
      <p>
        {dataAllowed(source.availability)
          ? t('product.resourcesCount', { count: source.resource_count })
          : t('explore.count.unavailable')}
      </p>
      {source.completeness === 'partial' ? <p role="status">{t('explore.count.partial')}</p> : null}
      {dataAllowed(source.availability) ? (
        <dl className="health-grid">
          {healthStates.map((state) => (
            <div key={state} className={`health-count health-count--${state}`}>
              <dt>{t(`product.health.${state}`)}</dt>
              <dd>{source.health[state]}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </article>
  );
}

/** Reads only the current samples that the overview already loaded, plus resource names. */
export function OverviewBoard({
  metrics,
  source,
  sourceId,
}: {
  readonly metrics: ProductMetricResult;
  readonly source: SourceSummary | undefined;
  readonly sourceId: string | undefined;
}) {
  const { formatNumber, t } = useLocale();
  const [metric, setMetric] = useState<'cpu' | 'memory'>('cpu');
  const cpu = valuesFor(metrics, 'cpu.usage.cores');
  const memory = valuesFor(metrics, 'memory.usage.bytes');
  const names = useResourceNames(sourceId, cpu.size + memory.size > 0);
  const nameOf = (id: string) => names.get(id) ?? compactResource(id);
  const formatUsage = (value: number, kind: 'cpu' | 'memory') =>
    kind === 'cpu'
      ? `${formatNumber(value, { maximumFractionDigits: 2 })} ${t('product.metric.cores')}`
      : `${formatNumber(value / mebibyte, { maximumFractionDigits: 0 })} ${t('product.metric.mib')}`;
  const usage = [...(metric === 'cpu' ? cpu : memory)].sort((left, right) =>
    nameOf(left[0]).localeCompare(nameOf(right[0])),
  );
  const scale = metric === 'cpu' ? 1 : mebibyte;
  const maximum = axisMaximum(Math.max(0, ...usage.map(([, value]) => value / scale)));
  const average =
    usage.length === 0
      ? 0
      : usage.reduce((sum, [, value]) => sum + value / scale, 0) / usage.length;
  const tick = (value: number) =>
    formatNumber(value, { notation: 'compact', maximumSignificantDigits: 3 });

  return (
    <div className="board">
      {source === undefined ? null : <HealthCard source={source} />}
      {cpu.size + memory.size === 0 ? null : (
        <>
          <section className="board-card board-card--usage" aria-labelledby="board-usage">
            <header>
              <h2 id="board-usage">{t('board.usage')}</h2>
              <fieldset className="segmented segmented--inline">
                <legend className="ui-sr-only">{t('board.usage.metric')}</legend>
                <div>
                  {(['cpu', 'memory'] as const).map((option) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name="board-usage-metric"
                        checked={metric === option}
                        onChange={() => {
                          setMetric(option);
                        }}
                      />
                      <span>{t(`board.${option}`)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </header>
            <ColumnChart
              key={metric}
              label={`${t('board.usage')}: ${t(`board.${metric}`)}`}
              maximum={maximum}
              formatTick={tick}
              average={{
                value: average,
                label: t('board.usage.average', { value: tick(average) }),
              }}
              columns={usage.slice(0, 16).map(([id, value]) => ({
                id,
                label: nameOf(id),
                value: value / scale,
                text: formatUsage(value, metric),
              }))}
            />
          </section>
          <LoadMap metrics={metrics} nameOf={nameOf} />
          <MemoryShare memory={memory} nameOf={nameOf} format={formatUsage} />
        </>
      )}
    </div>
  );
}

const loadRows = [
  ['cpu', 'cpu.usage.cores'],
  ['memory', 'memory.usage.bytes'],
  ['restarts', 'restart.count'],
] as const;

function LoadMap({
  metrics,
  nameOf,
}: {
  readonly metrics: ProductMetricResult;
  readonly nameOf: (id: string) => string;
}) {
  const { formatNumber, t } = useLocale();
  const rows = loadRows
    .map(([kind, name]) => {
      const values = valuesFor(metrics, name);
      return { kind, values, peak: Math.max(0, ...values.values()) };
    })
    .filter(({ values }) => values.size > 0);
  const ids = [...new Set(rows.flatMap(({ values }) => [...values.keys()]))]
    .sort((left, right) => nameOf(left).localeCompare(nameOf(right)))
    .slice(0, loadColumns);
  const display = (kind: (typeof loadRows)[number][0], value: number) =>
    kind === 'memory'
      ? formatNumber(value / mebibyte, { notation: 'compact', maximumSignificantDigits: 3 })
      : formatNumber(value, { maximumFractionDigits: 2 });
  return (
    <section className="board-card board-card--load" aria-labelledby="board-load">
      <header>
        <h2 id="board-load">{t('board.load')}</h2>
        <span className="heat-key" aria-hidden="true">
          {t('board.load.low')}
          {[0, 0.25, 0.5, 0.75, 1].map((heat) => (
            <i key={heat} style={{ '--heat': heat } as CSSProperties} />
          ))}
          {t('board.load.high')}
        </span>
      </header>
      <p>
        <Info aria-hidden="true" />
        {t('board.load.description')}
      </p>
      <div
        className="heat-scroll ui-focus-ring"
        tabIndex={0}
        role="region"
        aria-labelledby="board-load"
      >
        <table className="heat heat--values">
          <thead>
            <tr>
              <td />
              {ids.map((id) => (
                <th key={id} scope="col">
                  <bdi title={nameOf(id)}>{nameOf(id)}</bdi>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ kind, peak, values }, row) => (
              <tr key={kind}>
                <th scope="row">{t(`board.load.${kind}`)}</th>
                {ids.map((id, column) => {
                  const value = values.get(id);
                  const heat = value === undefined || peak === 0 ? 0 : value / peak;
                  return (
                    <td key={id}>
                      <span
                        className="heat__cell"
                        data-empty={value === undefined || undefined}
                        data-strong={heat >= 0.5 || undefined}
                        style={{ '--heat': heat, '--order': row + column } as CSSProperties}
                      >
                        {value === undefined ? '—' : display(kind, value)}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function MemoryShare({
  format,
  memory,
  nameOf,
}: {
  readonly format: (value: number, kind: 'memory') => string;
  readonly memory: ReadonlyMap<string, number>;
  readonly nameOf: (id: string) => string;
}) {
  const { formatNumber, t } = useLocale();
  const total = [...memory.values()].reduce((sum, value) => sum + value, 0);
  if (total === 0) return null;
  const ranked = [...memory].sort(
    (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
  );
  const top = ranked.slice(0, shareSlices).map(([id, value]) => ({ id, label: nameOf(id), value }));
  const rest = ranked.slice(shareSlices).reduce((sum, [, value]) => sum + value, 0);
  const slices = [
    ...top,
    ...(rest > 0 ? [{ id: 'others', label: t('board.others'), value: rest }] : []),
  ].map((slice, index) => ({
    ...slice,
    paint: {
      color:
        slice.id === 'others'
          ? 'var(--sp-border-strong)'
          : `var(--chart-vivid-${String(index + 1)})`,
    },
  }));
  const percent = (value: number) =>
    formatNumber(value / total, { style: 'percent', maximumFractionDigits: 0 });
  return (
    <section className="board-card board-card--share" aria-labelledby="board-share">
      <header>
        <h2 id="board-share">{t('board.share')}</h2>
      </header>
      <div className="donut-panel">
        <DonutChart slices={slices}>
          <strong>{percent(slices[0]?.value ?? 0)}</strong>
          <bdi>{slices[0]?.label}</bdi>
        </DonutChart>
        <ul className="share-list" aria-labelledby="board-share">
          {slices.map((slice) => (
            <li key={slice.id} style={slice.paint}>
              <span className="series-key" aria-hidden="true" />
              <bdi>{slice.label}</bdi>
              <strong>{format(slice.value, 'memory')}</strong>
              <span>{percent(slice.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
