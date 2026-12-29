import { TechnicalText } from '@stackplore/ui';
import { Activity, X } from '@stackplore/ui/icons';
import { Fragment, useId, useMemo, useState, type CSSProperties, type PointerEvent } from 'react';
import type { useLocale } from '../../i18n';
import {
  axisMaximum,
  buildSeries,
  compactResource,
  smoothPath,
  type TrendPoint,
} from './chart-series';
import type { MetricTrendRange } from './MetricTrend';
import type { PanelOptions } from './panel-options';
import { useElementSize } from './use-element-size';

const top = 8;
const timeTicks = [0, 0.25, 0.5, 0.75, 1];
const formatTimeOptions = { dateStyle: 'short', timeStyle: 'medium' } as const;
const tooltipRows = 6;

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
  readonly names: ReadonlyMap<string, string>;
  readonly options: PanelOptions;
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
  names,
  options,
  t,
}: PlotProps) {
  const plotId = useId();
  const [plotRef, { width, height }] = useElementSize<SVGSVGElement>(320, 96);
  const bottom = height - 8;
  const bars = options.visual === 'bars';
  const nameOf = (id: string) => names.get(id) ?? compactResource(id);
  const [focusedResource, setFocusedResource] = useState<string | null>(null);
  const [hoveredTime, setHoveredTime] = useState<bigint | null>(null);
  const [markedTime, setMarkedTime] = useState<bigint | null>(null);
  const series = useMemo(
    () =>
      buildSeries(points, options)
        .map(({ points: group, ...entry }) => ({
          ...entry,
          segments: coverageSegments(group),
          latest: group.at(-1),
        }))
        .sort((left, right) =>
          (names.get(left.id) ?? left.id).localeCompare(names.get(right.id) ?? right.id),
        ),
    [names, options, points],
  );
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
  const stacked = bars && options.stacked;
  const peak = useMemo(() => {
    const tallest = stacked
      ? observations.reduce(
          (most, { values }) =>
            Math.max(
              most,
              [...values.values()].reduce((sum, point) => sum + point.value, 0),
            ),
          0,
        )
      : samples.reduce((most, sample) => Math.max(most, sample.value), 0);
    return Math.max(tallest, options.warning ?? 0, options.critical ?? 0);
  }, [observations, options.critical, options.warning, samples, stacked]);
  const maximum = axisMaximum(peak);
  // Bars need half a slot at each end so the first and last observations stay whole.
  const slot = useMemo(() => {
    if (!bars) return 0;
    let gap = Number(end - start);
    for (let index = 1; index < observations.length; index += 1) {
      const [before, after] = [observations[index - 1], observations[index]];
      if (before !== undefined && after !== undefined)
        gap = Math.min(gap, Number(after.time - before.time));
    }
    return Math.max(3, Math.min(46, (gap / Number(end - start)) * width * 0.94));
  }, [bars, end, observations, start, width]);
  const inset = slot / 2;
  const geometry = useMemo(() => {
    const x = (time: bigint) =>
      inset + (Number(time - start) / Number(end - start)) * (width - 2 * inset);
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
          const observed = [first, ...rest].map(
            (point) => [x(point.time), y(point.value)] as const,
          );
          const shaped =
            options.curve === 'smooth'
              ? smoothPath(observed)
              : options.curve === 'step'
                ? observed.flatMap((point, index) => {
                    const previous = observed[index - 1];
                    return previous === undefined
                      ? [point]
                      : [[point[0], previous[1]] as const, point];
                  })
                : observed;
          const line = shaped.map(([px, py]) => `${px.toFixed(2)},${py.toFixed(2)}`).join(' ');
          const area = [
            [x(first.time), bottom].join(','),
            line,
            [x(last.time), bottom].join(','),
          ].join(' ');
          return { id: first.id, x: x(first.time), y: y(first.value), line, area };
        }),
      })),
    };
  }, [bottom, end, focused, inset, maximum, options.curve, series, start, width]);
  const barMarks = useMemo(() => {
    if (!bars) return [];
    const drawn = geometry.series;
    const barWidth = Math.max(2, slot * 0.62);
    return observations.flatMap((observation, order) => {
      let floor = 0;
      return drawn.flatMap(({ id, paint }, index) => {
        const point = observation.values.get(id);
        if (point === undefined) return [];
        const lane = stacked ? barWidth : barWidth / drawn.length;
        const base = stacked ? floor : 0;
        floor += point.value;
        const upper = geometry.y(base + point.value);
        const tall = geometry.y(base) - upper;
        return [
          {
            id: point.id,
            resourceId: id,
            paint,
            order,
            x: geometry.x(observation.time) - barWidth / 2 + (stacked ? 0 : lane * index),
            y: upper,
            width: Math.max(1, lane - (stacked ? 0 : 1)),
            height: Math.max(0.5, tall - (stacked && tall > 3 ? 1.5 : 0)),
          },
        ];
      });
    });
  }, [bars, geometry, observations, slot, stacked]);
  const mean =
    samples.length === 0
      ? 0
      : samples.reduce((sum, sample) => sum + sample.value, 0) / samples.length;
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
        ? `${formatValue(firstValue.value)} · ${formatTime(sample.timestamp)} · ${names.get(firstValue.resourceId) ?? firstValue.resourceId}`
        : `${formatTime(sample.timestamp)} · ${t('trend.cursor.count', { count: sample.values.size })}`;
  const maskId = `${plotId}-area`;
  const gradientId = `${plotId}-fade`;
  const hatchId = `${plotId}-hatch`;

  const legend = (
    <>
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
              {names.has(id) ? (
                <bdi className="trend-legend-name" title={id}>
                  {names.get(id)}
                </bdi>
              ) : (
                <TechnicalText title={id}>
                  {series.length === 1 ? id : compactResource(id)}
                </TechnicalText>
              )}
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
                  aria-label={names.get(id) ?? id}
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
    </>
  );

  return (
    <div className="trend-inspection">
      <div className="trend-plot" dir="ltr">
        <div className="trend-plot-scale" aria-hidden="true">
          {(height > 140 ? [1, 0.75, 0.5, 0.25, 0] : [1, 0.5, 0]).map((fraction) => (
            <span key={fraction} dir="auto">
              {formatCompactValue(maximum * fraction)}
              {fraction === 1 ? ` ${unitFor(maximum)}` : null}
            </span>
          ))}
        </div>
        <div className="trend-plot-graph">
          <svg
            ref={plotRef}
            className="trend-plot-svg"
            style={{ '--trend-fill': options.fill / 100 } as CSSProperties}
            data-visual={options.visual}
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
              <pattern
                id={hatchId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect width="6" height="6" fill="white" fillOpacity="0.28" />
                <rect width="2.4" height="6" fill="white" />
              </pattern>
              <mask
                id={`${plotId}-hatch-mask`}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={width}
                height={height}
              >
                <rect width={width} height={height} fill={`url(#${hatchId})`} />
              </mask>
            </defs>
            <g
              className="trend-gridlines"
              data-hidden={!options.grid || undefined}
              aria-hidden="true"
            >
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
            {bars && reading !== undefined ? (
              <rect
                className="trend-band"
                x={geometry.x(reading.time) - slot / 2}
                y={top}
                width={slot}
                height={bottom - top}
                rx="6"
              />
            ) : null}
            {bars
              ? geometry.series.map(({ id, paint }) => (
                  <g key={id} data-resource-id={id} style={paint}>
                    <title>{names.get(id) ?? id}</title>
                    {barMarks
                      .filter((mark) => mark.resourceId === id)
                      .map((mark) => (
                        <rect
                          key={mark.id}
                          className="trend-bar"
                          x={mark.x}
                          y={mark.y}
                          width={mark.width}
                          height={mark.height}
                          rx={Math.min(4, mark.width / 2, mark.height / 2)}
                          mask={options.hatch ? `url(#${plotId}-hatch-mask)` : undefined}
                          style={{ '--order': mark.order } as CSSProperties}
                        />
                      ))}
                  </g>
                ))
              : geometry.series.map(({ id, paint, dash, traces, latest }) => (
                  <g key={id} data-resource-id={id} style={paint}>
                    <title>{names.get(id) ?? id}</title>
                    {traces.map((trace) =>
                      trace.line === null ? (
                        <circle
                          key={trace.id}
                          cx={trace.x}
                          cy={trace.y}
                          r="2"
                          fill="currentColor"
                        />
                      ) : (
                        <Fragment key={trace.id}>
                          {options.fill === 0 ? null : (
                            <polygon
                              className="trend-area"
                              points={trace.area}
                              mask={`url(#${maskId})`}
                            />
                          )}
                          <polyline
                            strokeDasharray={dash}
                            strokeWidth={options.lineWidth}
                            vectorEffect="non-scaling-stroke"
                            points={trace.line}
                          />
                        </Fragment>
                      ),
                    )}
                    {options.points && latest !== undefined ? (
                      <circle
                        className="trend-end"
                        cx={geometry.x(latest.time)}
                        cy={geometry.y(latest.value)}
                        r={options.lineWidth + 1.5}
                      />
                    ) : null}
                  </g>
                ))}
            {options.average ? (
              <line
                className="trend-average"
                x1="0"
                x2={width}
                y1={geometry.y(mean)}
                y2={geometry.y(mean)}
              />
            ) : null}
            {(['warning', 'critical'] as const).map((level) => {
              const value = options[level];
              return value === null ? null : (
                <line
                  key={level}
                  className="trend-threshold"
                  data-tone={level}
                  x1="0"
                  x2={width}
                  y1={geometry.y(value)}
                  y2={geometry.y(value)}
                />
              );
            })}
            {reading === undefined ? null : (
              <g className="trend-crosshair" aria-hidden="true">
                <line
                  x1={geometry.x(reading.time)}
                  x2={geometry.x(reading.time)}
                  y1={top}
                  y2={bottom}
                />
                {(bars ? [] : [...reading.values.values()]).map((point) => (
                  <circle
                    key={point.id}
                    cx={geometry.x(point.time)}
                    cy={geometry.y(point.value)}
                    r="4"
                    style={series.find((item) => item.id === point.resourceId)?.paint}
                  />
                ))}
              </g>
            )}
          </svg>
          {reading === undefined ? null : (
            <div
              className="trend-tip"
              aria-hidden="true"
              data-side={geometry.x(reading.time) > width / 2 ? 'before' : 'after'}
              style={{
                insetInlineStart: `${((geometry.x(reading.time) / width) * 100).toFixed(2)}%`,
              }}
            >
              <span className="trend-tip__time">{formatTime(reading.timestamp)}</span>
              {[...reading.values.values()]
                .sort((left, right) => right.value - left.value)
                .slice(0, tooltipRows)
                .map((point) => (
                  <span
                    key={point.id}
                    className="trend-tip__row"
                    style={series.find((item) => item.id === point.resourceId)?.paint}
                  >
                    <i />
                    <bdi>{nameOf(point.resourceId)}</bdi>
                    <b>{formatCompactValue(point.value)}</b>
                  </span>
                ))}
              {reading.values.size > tooltipRows ? (
                <span className="trend-tip__more">
                  +{formatNumber(reading.values.size - tooltipRows)}
                </span>
              ) : null}
            </div>
          )}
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
      {options.legend ? legend : null}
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
