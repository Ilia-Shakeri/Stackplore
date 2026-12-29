import { TechnicalText } from '@stackplore/ui';
import { useState, type CSSProperties } from 'react';

import type { useLocale } from '../../i18n';
import {
  axisMaximum,
  buildSeries,
  compactResource,
  reduceSeries,
  thresholdTone,
  type ChartSeries,
  type TrendPoint,
} from './chart-series';
import { ColumnChart, DialGauge, DonutChart, Sparkline } from './ChartMarks';
import type { PanelOptions } from './panel-options';

export interface PanelVisualProps {
  readonly formatDate: ReturnType<typeof useLocale>['formatDate'];
  readonly formatNumber: ReturnType<typeof useLocale>['formatNumber'];
  readonly formatValue: (value: number) => string;
  readonly names: ReadonlyMap<string, string>;
  readonly options: PanelOptions;
  readonly points: readonly TrendPoint[];
  readonly t: ReturnType<typeof useLocale>['t'];
  readonly title: string;
}

interface Reading {
  readonly label: string;
  readonly series: ChartSeries;
  readonly tone: string | undefined;
  readonly value: number;
}

function SeriesName({ reading }: { readonly reading: Reading }) {
  return reading.label === reading.series.id ? (
    <TechnicalText title={reading.series.id}>{compactResource(reading.series.id)}</TechnicalText>
  ) : (
    <bdi title={reading.series.id}>{reading.label}</bdi>
  );
}

/** Every visualization except the time plot: one reduced value, or one row, per resource. */
export function PanelVisual(props: PanelVisualProps) {
  const { formatNumber, formatValue, names, options, points, t, title } = props;
  const [active, setActive] = useState<string>();
  const readings = buildSeries(points, options).map((series): Reading => {
    const value = reduceSeries(series.points, options.reducer);
    return {
      series,
      value,
      label: names.get(series.id) ?? series.id,
      tone: thresholdTone(value, options),
    };
  });
  readings.sort((left, right) => left.label.localeCompare(right.label));
  const peak = readings.reduce((most, reading) => Math.max(most, reading.value), 0);
  const maximum = axisMaximum(Math.max(peak, options.warning ?? 0, options.critical ?? 0));
  const total = readings.reduce((sum, reading) => sum + reading.value, 0);
  const compact = (value: number) =>
    formatNumber(value, { notation: 'compact', maximumSignificantDigits: 3 });
  const percent = (value: number) =>
    formatNumber(value, { style: 'percent', maximumFractionDigits: 0 });
  const reducer = t(`panel.reducer.${options.reducer}`);

  if (options.visual === 'columns') {
    const mean = readings.length === 0 ? 0 : total / readings.length;
    return (
      <ColumnChart
        colorful
        label={`${title}. ${reducer}`}
        grid={options.grid}
        hatch={options.hatch}
        maximum={maximum}
        formatTick={compact}
        average={
          options.average
            ? { value: mean, label: t('panel.average', { value: compact(mean) }) }
            : undefined
        }
        columns={readings.map(({ label, series, tone, value }) => ({
          id: series.id,
          label: compactResource(label),
          value,
          text: formatValue(value),
          paint: series.paint,
          tone,
        }))}
      />
    );
  }
  if (options.visual === 'heatmap') return <TimeHeatmap {...props} readings={readings} />;
  if (options.visual === 'donut') {
    const chosen = readings.find(({ series }) => series.id === active);
    const largest = [...readings].sort((left, right) => right.value - left.value)[0];
    const shown = chosen ?? largest;
    return (
      <div className="donut-panel">
        <DonutChart
          active={chosen?.series.id}
          slices={readings.map(({ series, value }) => ({
            id: series.id,
            value,
            paint: series.paint,
          }))}
        >
          {shown === undefined ? null : (
            <>
              <strong>{percent(total === 0 ? 0 : shown.value / total)}</strong>
              <SeriesName reading={shown} />
            </>
          )}
        </DonutChart>
        <ul className="share-list" aria-label={`${title}. ${reducer}`}>
          {readings.map((reading) => (
            <li
              key={reading.series.id}
              style={reading.series.paint}
              onPointerEnter={() => {
                setActive(reading.series.id);
              }}
              onPointerLeave={() => {
                setActive(undefined);
              }}
            >
              <span className="series-key" aria-hidden="true" />
              <SeriesName reading={reading} />
              <strong>{formatValue(reading.value)}</strong>
              <span>{percent(total === 0 ? 0 : reading.value / total)}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <ul
      className={`reading-grid reading-grid--${options.visual}`}
      aria-label={`${title}. ${reducer}`}
    >
      {readings.map((reading, index) => (
        <li
          key={reading.series.id}
          data-tone={reading.tone}
          style={{ ...reading.series.paint, '--order': index } as CSSProperties}
        >
          {options.visual === 'gauge' ? (
            <DialGauge fraction={reading.value / maximum}>
              <strong>{formatValue(reading.value)}</strong>
            </DialGauge>
          ) : options.visual === 'bargauge' ? (
            <>
              <strong>{formatValue(reading.value)}</strong>
              <span
                className="cell-meter"
                aria-hidden="true"
                style={{ '--share': reading.value / maximum } as CSSProperties}
              />
            </>
          ) : (
            <>
              <strong>{formatValue(reading.value)}</strong>
              <Sparkline values={reading.series.points.map((point) => point.value)} />
            </>
          )}
          <span className="reading-grid__name">
            <SeriesName reading={reading} />
            {reading.tone === undefined ? null : (
              <em>{t(reading.tone === 'critical' ? 'panel.critical' : 'panel.warning')}</em>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

const heatColumns = 24;

function TimeHeatmap({
  formatDate,
  formatValue,
  points,
  readings,
  title,
}: PanelVisualProps & { readonly readings: readonly Reading[] }) {
  const times = [...new Map(points.map((point) => [point.time, point.timestamp]))].slice(
    -heatColumns,
  );
  const byKey = new Map(
    points.map((point) => [`${point.resourceId}@${String(point.time)}`, point.value]),
  );
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const span = Math.max(...values) - low;
  return (
    <div className="heat-scroll ui-focus-ring" tabIndex={0} role="region" aria-label={title}>
      <table className="heat">
        <thead>
          <tr>
            <td />
            {times.map(([time, timestamp], index) => (
              <th key={String(time)} scope="col" data-sparse={index % 3 !== 0 || undefined}>
                <time dateTime={timestamp}>
                  {formatDate(Date.parse(timestamp), { hour: 'numeric', minute: '2-digit' })}
                </time>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {readings.map((reading, row) => (
            <tr key={reading.series.id}>
              <th scope="row">
                <SeriesName reading={reading} />
              </th>
              {times.map(([time, timestamp], column) => {
                const value = byKey.get(`${reading.series.id}@${String(time)}`);
                const heat = value === undefined || span === 0 ? 0 : (value - low) / span;
                return (
                  <td
                    key={String(time)}
                    title={
                      value === undefined
                        ? undefined
                        : `${reading.label} · ${formatValue(value)} · ${formatDate(Date.parse(timestamp), { timeStyle: 'short' })}`
                    }
                  >
                    <span
                      className="heat__cell"
                      data-empty={value === undefined || undefined}
                      style={{ '--heat': heat, '--order': row + column } as CSSProperties}
                    >
                      <span className="ui-sr-only">
                        {value === undefined ? '—' : formatValue(value)}
                      </span>
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
