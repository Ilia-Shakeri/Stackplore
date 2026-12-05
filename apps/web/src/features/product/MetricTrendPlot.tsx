import { TechnicalText } from '@stackplore/ui';
import { Fragment, useMemo, useState, type PointerEvent } from 'react';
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
const formatTimeOptions = { dateStyle: 'short', timeStyle: 'medium' } as const;

function seriesStyle(resourceId: string) {
  let hash = 2166136261;
  for (const character of resourceId)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  return {
    color: `var(--sp-chart-${String((hash % 6) + 1)})`,
    dash: ['', '7 3', '2 3'][Math.floor(hash / 6) % 3],
  };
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

function axisMaximum(peak: number) {
  if (peak === 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  if (magnitude === 0) return peak;
  const step = [1, 2, 2.5, 5, 10].find((step) => step * magnitude >= peak) ?? 10;
  return step * magnitude;
}

interface PlotProps {
  readonly points: readonly TrendPoint[];
  readonly range: MetricTrendRange;
  readonly start: bigint;
  readonly end: bigint;
  readonly title: string;
  readonly unit: string;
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
  unit,
  formatDate,
  formatNumber,
  formatValue,
  t,
}: PlotProps) {
  const [focusedResource, setFocusedResource] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [markedId, setMarkedId] = useState<string | null>(null);
  const series = useMemo(() => {
    const groups = new Map<string, TrendPoint[]>();
    for (const point of points) {
      const group = groups.get(point.resourceId) ?? [];
      group.push(point);
      groups.set(point.resourceId, group);
    }
    return [...groups]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, group]) => ({ id, ...seriesStyle(id), segments: coverageSegments(group) }));
  }, [points]);
  const focused = series.find((item) => item.id === focusedResource);
  const visibleSeries = focused === undefined ? series : [focused];
  const samples =
    focused === undefined ? points : points.filter((point) => point.resourceId === focused.id);
  const maximum = axisMaximum(Math.max(0, ...samples.map((sample) => sample.value)));
  const x = (time: bigint) => (Number(time - start) / Number(end - start)) * width;
  const y = (value: number) => bottom - (value / maximum) * (bottom - top);
  const hovered = samples.find((point) => point.id === hoveredId);
  const reading = hovered ?? samples.find((point) => point.id === markedId);
  const defaultIndex = samples.length - 1;
  const readingIndex = reading === undefined ? defaultIndex : samples.indexOf(reading);
  const sample = samples[readingIndex];
  const formatTime = (timestamp: string) => formatDate(Date.parse(timestamp), formatTimeOptions);
  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    let nearest: TrendPoint | undefined;
    let best = Infinity;
    for (const point of samples) {
      const dx = (x(point.time) / width) * rect.width - (event.clientX - rect.left);
      if (Math.abs(dx) > 24) continue;
      const dy = (y(point.value) / height) * rect.height - (event.clientY - rect.top);
      const distance = dx * dx + dy * dy;
      if (distance < best) {
        best = distance;
        nearest = point;
      }
    }
    return nearest?.id ?? null;
  };
  const displayTime = sample === undefined ? '' : formatTime(sample.timestamp);
  const displayValue = sample === undefined ? '' : formatValue(sample.value);
  const chooseSeries = (resource: string | null) => {
    setFocusedResource(resource);
    setHoveredId(null);
    setMarkedId(null);
  };

  return (
    <div className="trend-inspection">
      <div className="trend-plot" dir="ltr">
        <div className="trend-plot-scale" aria-hidden="true">
          {[1, 0.5, 0].map((fraction) => (
            <span key={fraction} dir="auto">
              {formatNumber(maximum * fraction, {
                notation: 'compact',
                maximumSignificantDigits: 3,
              })}
              {fraction === 1 ? ` ${unit}` : null}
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
            onPointerMove={(event) => {
              if (event.pointerType !== 'touch') setHoveredId(pick(event));
            }}
            onPointerLeave={() => {
              setHoveredId(null);
            }}
            onPointerUp={(event) => {
              if (event.button === 0) setMarkedId(pick(event));
            }}
          >
            <title>{title}</title>
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
              <line key={tick} x1={tick * width} x2={tick * width} y1={top} y2={bottom} />
            ))}
            {[top, (top + bottom) / 2, bottom].map((tick) => (
              <line key={tick} x1="0" x2={width} y1={tick} y2={tick} />
            ))}
            {visibleSeries.map(({ id, color, dash, segments }) => (
              <g key={id} data-resource-id={id} style={{ color }}>
                <title>{id}</title>
                {segments.map(([first, ...rest]) => {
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
                  const trace = [first, ...rest]
                    .map((point) => `${x(point.time).toFixed(2)},${y(point.value).toFixed(2)}`)
                    .join(' ');
                  const last = rest.at(-1) ?? first;
                  const startOfArea = [x(first.time), bottom].join(',');
                  const endOfArea = [x(last.time), bottom].join(',');
                  return (
                    <Fragment key={first.id}>
                      {visibleSeries.length === 1 ? (
                        <polygon
                          className="trend-area"
                          points={`${startOfArea} ${trace} ${endOfArea}`}
                        />
                      ) : null}
                      <polyline
                        strokeDasharray={dash}
                        vectorEffect="non-scaling-stroke"
                        points={trace}
                      />
                    </Fragment>
                  );
                })}
              </g>
            ))}
            {reading === undefined ? null : (
              <g className="trend-crosshair" aria-hidden="true">
                <line x1={x(reading.time)} x2={x(reading.time)} y1={top} y2={bottom} />
                <line x1="0" x2={width} y1={y(reading.value)} y2={y(reading.value)} />
                <circle
                  cx={x(reading.time)}
                  cy={y(reading.value)}
                  r="3.5"
                  style={{ color: seriesStyle(reading.resourceId).color }}
                />
              </g>
            )}
          </svg>
          <div className="trend-time-axis">
            {[range.from, range.to].map((boundary) => (
              <time key={boundary} dateTime={boundary} dir="auto" title={boundary}>
                {formatTime(boundary)}
              </time>
            ))}
          </div>
        </div>
      </div>
      <div className="trend-observation">
        {sample !== undefined ? (
          <label>
            {t('trend.inspect')}
            <input
              className="ui-focus-ring"
              dir="ltr"
              type="range"
              min="0"
              max={defaultIndex}
              value={readingIndex}
              aria-valuetext={`${displayValue} · ${displayTime} · ${sample.resourceId}`}
              onFocus={() => {
                setHoveredId(null);
                setMarkedId(sample.id);
              }}
              onChange={(event) => {
                setHoveredId(null);
                setMarkedId(samples[Number(event.currentTarget.value)]?.id ?? null);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setHoveredId(null);
                  setMarkedId(null);
                }
              }}
            />
          </label>
        ) : null}
        <div className="trend-observation-value">
          {reading === undefined ? (
            <p>{t('trend.sampleCount', { count: samples.length })}</p>
          ) : (
            <>
              <strong>{displayValue}</strong>
              <time dateTime={reading.timestamp}>{displayTime}</time>
              <TechnicalText title={reading.resourceId}>{reading.resourceId}</TechnicalText>
            </>
          )}
        </div>
      </div>
      <ul className="trend-legend" aria-label={t('trend.resource')}>
        {series.length > 1 ? (
          <li>
            <button
              className="ui-focus-ring"
              type="button"
              aria-pressed={focused === undefined}
              onClick={() => {
                chooseSeries(null);
              }}
            >
              {t('trend.allSeries')}
            </button>
          </li>
        ) : null}
        {series.map(({ id, color, dash }) => (
          <li key={id}>
            {series.length === 1 ? (
              <span>
                <SeriesSwatch color={color} dash={dash} />
                <TechnicalText title={id}>{id}</TechnicalText>
              </span>
            ) : (
              <button
                className="ui-focus-ring"
                type="button"
                title={id}
                aria-pressed={focused?.id === id}
                onClick={() => {
                  chooseSeries(focused?.id === id ? null : id);
                }}
              >
                <SeriesSwatch color={color} dash={dash} />
                <TechnicalText>{id}</TechnicalText>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function SeriesSwatch({
  color,
  dash,
}: {
  readonly color: string;
  readonly dash: string | undefined;
}) {
  return (
    <svg viewBox="0 0 24 8" aria-hidden="true" style={{ color }}>
      <polyline points="0,4 24,4" strokeDasharray={dash} />
    </svg>
  );
}
