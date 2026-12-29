import { TechnicalText } from '@stackplore/ui';
import { Activity, X } from '@stackplore/ui/icons';
import { Fragment, useId, useMemo, useState, type CSSProperties, type PointerEvent } from 'react';
import type { useLocale } from '../../i18n';
import type { MetricTrendRange } from './MetricTrend';

export interface TrendPoint {
  readonly time: bigint;
  readonly interval: bigint;
  readonly timestamp: string;
  readonly value: number;
  readonly resourceId: string;
  readonly id: string;
}

const width = 320;
const height = 96;
const top = 8;
const bottom = 88;
const timeTicks = [0, 0.25, 0.5, 0.75, 1];
const formatTimeOptions = { dateStyle: 'short', timeStyle: 'medium' } as const;
const lineStyles = [
  'none',
  '2 3',
  '8 4',
  '8 3 2 3',
  '2 6',
  '1 3 1 6',
  '4 3',
  '4 3 1 3',
  '12 5',
  '8 3 1 3 1 3',
];

function seriesColor(resourceId: string) {
  let hash = 2166136261;
  for (const character of resourceId)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return `var(--sp-chart-${String((hash % 6) + 1)})`;
}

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

function groupObservations(points: readonly TrendPoint[]) {
  const byTime = new Map<
    bigint,
    { time: bigint; timestamp: string; values: Map<string, TrendPoint> }
  >();
  for (const point of points) {
    let observation = byTime.get(point.time);
    if (observation === undefined) {
      observation = { time: point.time, timestamp: point.timestamp, values: new Map() };
      byTime.set(point.time, observation);
    }
    observation.values.set(point.resourceId, point);
  }
  return [...byTime.values()];
}

function axisMaximum(peak: number) {
  if (peak === 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  if (magnitude === 0) return peak;
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * magnitude >= peak) ?? 10;
  return step * magnitude || peak;
}

function compactResource(resourceId: string) {
  return resourceId.length > 18 ? `${resourceId.slice(0, 9)}…${resourceId.slice(-4)}` : resourceId;
}

interface PlotProps {
  readonly points: readonly TrendPoint[];
  readonly range: MetricTrendRange;
  readonly start: bigint;
  readonly end: bigint;
  readonly title: string;
  readonly unitFor: (value: number) => string;
  readonly formatDate: ReturnType<typeof useLocale>['formatDate'];
  readonly formatNumber: ReturnType<typeof useLocale>['formatNumber'];
  readonly formatValue: (value: number) => string;
  readonly t: ReturnType<typeof useLocale>['t'];
}

export function MetricTrendPlot({
  points,
  range,
  start,
  end,
  title,
  unitFor,
  formatDate,
  formatNumber,
  formatValue,
  t,
}: PlotProps) {
  const plotId = useId();
  const [focusedResource, setFocusedResource] = useState<string | null>(null);
  const [hoveredTime, setHoveredTime] = useState<bigint | null>(null);
  const [markedTime, setMarkedTime] = useState<bigint | null>(null);
  const series = useMemo(() => {
    const groups = new Map<string, TrendPoint[]>();
    for (const point of points) {
      const group = groups.get(point.resourceId);
      if (group === undefined) groups.set(point.resourceId, [point]);
      else group.push(point);
    }
    // Assign patterns before focus filtering. Forced colors share a single palette entry.
    const colorUses = new Map<string, number>();
    return [...groups]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, group], index) => {
        const color = seriesColor(id);
        const occurrence = colorUses.get(color) ?? 0;
        colorUses.set(color, occurrence + 1);
        const dash = lineStyles[occurrence % lineStyles.length];
        const paint = {
          color,
          '--trend-contrast-dash': lineStyles[index % lineStyles.length],
        };
        return { id, paint, dash, segments: coverageSegments(group), latest: group.at(-1) };
      });
  }, [points]);
  const focused = series.find((item) => item.id === focusedResource);
  const samples = useMemo(
    () =>
      focused === undefined ? points : points.filter((point) => point.resourceId === focused.id),
    [focused, points],
  );
  const allObservations = useMemo(() => groupObservations(points), [points]);
  const observations = useMemo(
    () => (focused === undefined ? allObservations : groupObservations(samples)),
    [allObservations, focused, samples],
  );
  const peak = useMemo(
    () => samples.reduce((maximum, sample) => Math.max(maximum, sample.value), 0),
    [samples],
  );
  const maximum = axisMaximum(peak);
  const geometry = useMemo(() => {
    const x = (time: bigint) => (Number(time - start) / Number(end - start)) * width;
    const y = (value: number) => bottom - (value / maximum) * (bottom - top);
    const visible = focused === undefined ? series : [focused];
    return {
      x,
      y,
      series: visible.map(({ segments, ...entry }) => ({
        ...entry,
        traces: segments.map(([first, ...rest]) => {
          const last = rest.at(-1);
          if (last === undefined) {
            return { id: first.id, x: x(first.time), y: y(first.value), line: null };
          }
          const line = [first, ...rest]
            .map((point) => `${x(point.time).toFixed(2)},${y(point.value).toFixed(2)}`)
            .join(' ');
          const area = [
            [x(first.time), bottom].join(','),
            line,
            [x(last.time), bottom].join(','),
          ].join(' ');
          return { id: first.id, x: x(first.time), y: y(first.value), line, area };
        }),
      })),
    };
  }, [end, focused, maximum, series, start]);
  const reading =
    observations.find(({ time }) => time === hoveredTime) ??
    observations.find(({ time }) => time === markedTime);
  const legendValues =
    reading === undefined
      ? undefined
      : allObservations.find(({ time }) => time === reading.time)?.values;
  const defaultIndex = observations.length - 1;
  const readingIndex = reading === undefined ? defaultIndex : observations.indexOf(reading);
  const sample = observations[readingIndex];
  const formatTime = (timestamp: string) => formatDate(Date.parse(timestamp), formatTimeOptions);
  const formatCompactValue = (value: number) =>
    formatNumber(value, { notation: 'compact', maximumSignificantDigits: 3 });
  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const pointerX = event.clientX - rect.left;
    let nearest: bigint | null = null;
    let distance = 24;
    for (const { time } of observations) {
      const offset = Math.abs((geometry.x(time) / width) * rect.width - pointerX);
      if (offset < distance) {
        nearest = time;
        distance = offset;
      }
    }
    return nearest;
  };
  const clearReading = () => {
    setHoveredTime(null);
    setMarkedTime(null);
  };
  const chooseSeries = (resource: string | null) => {
    setFocusedResource(resource);
    clearReading();
  };
  const firstValue = sample?.values.values().next().value;
  const valueText =
    sample === undefined || firstValue === undefined
      ? undefined
      : sample.values.size === 1
        ? `${formatValue(firstValue.value)} · ${formatTime(sample.timestamp)} · ${firstValue.resourceId}`
        : `${formatTime(sample.timestamp)} · ${t('trend.cursor.count', { count: sample.values.size })}`;
  const maskId = `${plotId}-area`;
  const gradientId = `${plotId}-fade`;

  return (
    <div className="trend-inspection">
      <div className="trend-plot" dir="ltr">
        <div className="trend-plot-scale" aria-hidden="true">
          {[1, 0.5, 0].map((fraction) => (
            <span key={fraction} dir="auto">
              {formatCompactValue(maximum * fraction)}
              {fraction === 1 ? ` ${unitFor(maximum)}` : null}
            </span>
          ))}
        </div>
        <div className="trend-plot-graph">
          <svg
            className="trend-plot-svg"
            viewBox={[0, 0, width, height].join(' ')}
            role="img"
            aria-label={title}
            preserveAspectRatio="none"
            data-series-view={geometry.series.length === 1 ? 'single' : 'comparison'}
            onPointerMove={(event) => {
              if (event.pointerType !== 'touch') setHoveredTime(pick(event));
            }}
            onPointerLeave={() => {
              setHoveredTime(null);
            }}
            onPointerCancel={() => {
              setHoveredTime(null);
            }}
            onPointerUp={(event) => {
              if (event.button === 0) setMarkedTime(pick(event));
            }}
          >
            <title>{title}</title>
            <defs>
              <linearGradient id={gradientId} x2="0%" y2="100%">
                <stop stopColor="white" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>
              <mask
                id={maskId}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={width}
                height={height}
              >
                <rect width={width} height={height} fill={`url(#${gradientId})`} />
              </mask>
            </defs>
            <g className="trend-gridlines" aria-hidden="true">
              {timeTicks.map((tick) => (
                <line key={tick} x1={tick * width} x2={tick * width} y1={top} y2={bottom} />
              ))}
              {timeTicks.map((tick) => (
                <line
                  key={tick}
                  data-minor={tick === 0.25 || tick === 0.75 ? '' : undefined}
                  x1="0"
                  x2={width}
                  y1={top + (bottom - top) * tick}
                  y2={top + (bottom - top) * tick}
                />
              ))}
            </g>
            {geometry.series.map(({ id, paint, dash, traces }) => (
              <g key={id} data-resource-id={id} style={paint}>
                <title>{id}</title>
                {traces.map((trace) =>
                  trace.line === null ? (
                    <circle key={trace.id} cx={trace.x} cy={trace.y} r="2" fill="currentColor" />
                  ) : (
                    <Fragment key={trace.id}>
                      <polygon
                        className="trend-area"
                        points={trace.area}
                        mask={`url(#${maskId})`}
                      />
                      <polyline
                        strokeDasharray={dash}
                        vectorEffect="non-scaling-stroke"
                        points={trace.line}
                      />
                    </Fragment>
                  ),
                )}
              </g>
            ))}
            {reading === undefined ? null : (
              <g className="trend-crosshair" aria-hidden="true">
                <line
                  x1={geometry.x(reading.time)}
                  x2={geometry.x(reading.time)}
                  y1={top}
                  y2={bottom}
                />
                {[...reading.values.values()].map((point) => (
                  <circle
                    key={point.id}
                    cx={geometry.x(point.time)}
                    cy={geometry.y(point.value)}
                    r="3.25"
                    style={{ color: seriesColor(point.resourceId) }}
                  />
                ))}
              </g>
            )}
          </svg>
          <div className="trend-time-axis">
            <time dateTime={range.from} dir="auto" title={range.from}>
              {formatTime(range.from)}
            </time>
            <span className="trend-axis-middle" dir="auto" aria-hidden="true">
              {formatDate(Number((start + end) / 2_000n), {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
            <time dateTime={range.to} dir="auto" title={range.to}>
              {formatTime(range.to)}
            </time>
          </div>
        </div>
      </div>
      <div className="trend-observation" data-reading={reading !== undefined || undefined}>
        {sample === undefined ? null : (
          <label>
            <span>{t('trend.inspect')}</span>
            <input
              className="ui-focus-ring"
              dir="ltr"
              type="range"
              min="0"
              max={defaultIndex}
              value={readingIndex}
              aria-valuetext={valueText}
              onFocus={() => {
                setHoveredTime(null);
                setMarkedTime(sample.time);
              }}
              onChange={(event) => {
                setHoveredTime(null);
                setMarkedTime(observations[Number(event.currentTarget.value)]?.time ?? null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') clearReading();
              }}
            />
          </label>
        )}
        <div className="trend-observation-value">
          {reading === undefined ? (
            <p>{t('trend.sampleCount', { count: samples.length })}</p>
          ) : (
            <>
              <time dateTime={reading.timestamp} title={reading.timestamp}>
                {formatTime(reading.timestamp)}
              </time>
              <p>{t('trend.cursor.count', { count: reading.values.size })}</p>
              {reading.values.size === 1 && firstValue !== undefined ? (
                <strong>{formatValue(firstValue.value)}</strong>
              ) : null}
            </>
          )}
          {markedTime !== null && reading !== undefined ? (
            <button
              className="trend-clear-reading ui-focus-ring"
              type="button"
              aria-label={t('trend.cursor.clear')}
              onClick={(event) => {
                const input = event.currentTarget
                  .closest('.trend-observation')
                  ?.querySelector<HTMLInputElement>('input');
                input?.focus();
                clearReading();
              }}
            >
              <X size={15} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
      <div className="trend-legend-heading" aria-hidden="true">
        <span>{t('trend.resource')}</span>
        <span>{t(reading === undefined ? 'trend.values.latest' : 'trend.values.atTime')}</span>
      </div>
      <ul className="trend-legend" aria-label={t('trend.resource')}>
        {series.length > 1 ? (
          <li>
            <button
              className="trend-all-series ui-focus-ring"
              type="button"
              aria-pressed={focused === undefined}
              onClick={() => {
                chooseSeries(null);
              }}
            >
              <Activity aria-hidden="true" />
              {t('trend.allSeries')}
            </button>
          </li>
        ) : null}
        {series.map(({ id, paint, dash, latest }, index) => {
          const point = reading === undefined ? latest : legendValues?.get(id);
          const valueId = `${plotId}-resource-${String(index)}`;
          const content = (
            <>
              <SeriesSwatch paint={paint} dash={dash} />
              <TechnicalText title={id}>
                {series.length === 1 ? id : compactResource(id)}
              </TechnicalText>
              <span id={valueId} className="sr-only">
                {t(reading === undefined ? 'trend.values.latest' : 'trend.values.atTime')}
                {'. '}
                {point === undefined ? t('trend.values.missing') : formatValue(point.value)}
              </span>
              <span className="trend-legend-value" aria-hidden="true">
                {point === undefined ? (
                  <abbr title={t('trend.values.missing')}>—</abbr>
                ) : (
                  <data value={point.value} title={formatValue(point.value)}>
                    {formatCompactValue(point.value)}
                  </data>
                )}
              </span>
            </>
          );
          return (
            <li key={id}>
              {series.length === 1 ? (
                <span>{content}</span>
              ) : (
                <button
                  className="ui-focus-ring"
                  type="button"
                  title={id}
                  aria-label={id}
                  aria-describedby={valueId}
                  aria-pressed={focused?.id === id}
                  onClick={() => {
                    chooseSeries(focused?.id === id ? null : id);
                  }}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function SeriesSwatch({
  paint,
  dash,
}: {
  readonly paint: CSSProperties;
  readonly dash: string | undefined;
}) {
  return (
    <svg viewBox="0 0 24 8" aria-hidden="true" style={paint}>
      <polyline points="0,4 24,4" strokeDasharray={dash} />
    </svg>
  );
}
