import './chart-marks.css';
import { useState, type CSSProperties, type ReactNode } from 'react';

const ticks = Array.from({ length: 31 }, (_, index) => index / 30);
const arc = (radius: number, from: number, to: number) => {
  const point = (fraction: number) => {
    const angle = Math.PI * (1 - fraction);
    return `${(120 + radius * Math.cos(angle)).toFixed(2)} ${(118 - radius * Math.sin(angle)).toFixed(2)}`;
  };
  return `M ${point(from)} A ${String(radius)} ${String(radius)} 0 0 1 ${point(to)}`;
};

/** Half dial with a tick ring. The caller supplies the readable value as text. */
export function DialGauge({
  children,
  fraction,
  paint,
  tone,
}: {
  readonly children: ReactNode;
  readonly fraction: number;
  readonly paint?: CSSProperties;
  readonly tone?: string | undefined;
}) {
  const value = Math.min(1, Math.max(0, fraction));
  return (
    <div className="dial" data-tone={tone} style={paint}>
      <svg viewBox="0 0 240 132" aria-hidden="true">
        {ticks.map((tick) => {
          const angle = Math.PI * (1 - tick);
          const reach = Math.round(tick * 30) % 5 === 0 ? 116 : 112;
          return (
            <line
              key={tick}
              data-passed={tick <= value || undefined}
              x1={120 + 104 * Math.cos(angle)}
              x2={120 + reach * Math.cos(angle)}
              y1={118 - 104 * Math.sin(angle)}
              y2={118 - reach * Math.sin(angle)}
            />
          );
        })}
        <path className="dial__track" d={arc(86, 0, 1)} pathLength="1" />
        <path
          className="dial__value"
          d={arc(86, 0, 1)}
          pathLength="1"
          strokeDasharray={`${String(value)} 2`}
          style={{ '--dial-value': value } as CSSProperties}
        />
        <g
          className="dial__knob"
          style={{ '--dial-angle': `${String(value * 180)}deg` } as CSSProperties}
        >
          <circle cx="34" cy="118" r="12" />
          <circle cx="34" cy="118" r="4" />
        </g>
      </svg>
      <div className="dial__reading">{children}</div>
    </div>
  );
}

export interface Slice {
  readonly id: string;
  readonly value: number;
  readonly paint: CSSProperties;
}

export function DonutChart({
  active,
  children,
  slices,
}: {
  readonly active?: string | undefined;
  readonly children: ReactNode;
  readonly slices: readonly Slice[];
}) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  let offset = 0;
  const gap = slices.length > 1 ? 0.008 : 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <circle className="donut__track" cx="100" cy="100" r="80" />
        {slices.map((slice) => {
          const share = total === 0 ? 0 : slice.value / total;
          const start = offset;
          offset += share;
          return (
            <circle
              key={slice.id}
              className="donut__slice"
              cx="100"
              cy="100"
              r="80"
              pathLength="1"
              data-muted={(active !== undefined && active !== slice.id) || undefined}
              strokeDasharray={`${Math.max(0, share - gap).toFixed(4)} 1`}
              strokeDashoffset={(-start - gap / 2).toFixed(4)}
              style={slice.paint}
            />
          );
        })}
      </svg>
      <div className="donut__reading">{children}</div>
    </div>
  );
}

export interface Column {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  readonly text: string;
  readonly paint?: CSSProperties;
  readonly tone?: string | undefined;
}

/** Pill columns: hatched at rest, solid for the column being read. */
export function ColumnChart({
  average,
  columns,
  formatTick,
  grid = true,
  hatch = true,
  label,
  maximum,
  colorful = false,
}: {
  readonly average?: { readonly label: string; readonly value: number } | undefined;
  readonly colorful?: boolean;
  readonly columns: readonly Column[];
  readonly formatTick: (value: number) => string;
  readonly grid?: boolean;
  readonly hatch?: boolean;
  readonly label: string;
  readonly maximum: number;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const peak = columns.reduce<Column | undefined>(
    (best, column) => (best === undefined || column.value > best.value ? column : best),
    undefined,
  );
  const active = columns.find((column) => column.id === chosen) ?? peak;
  return (
    <div className="columns-chart" data-grid={grid || undefined}>
      <div className="columns-chart__scale" aria-hidden="true">
        {[1, 0.75, 0.5, 0.25, 0].map((fraction) => (
          <span key={fraction}>{formatTick(maximum * fraction)}</span>
        ))}
      </div>
      <ul
        aria-label={label}
        data-hatch={hatch || undefined}
        data-colorful={colorful || undefined}
        onPointerLeave={() => {
          setChosen(null);
        }}
      >
        {columns.map((column, index) => (
          <li
            key={column.id}
            data-edge={index > columns.length / 2 ? 'end' : 'start'}
            style={
              {
                ...column.paint,
                '--column': `${((column.value / maximum) * 100).toFixed(2)}%`,
                '--order': index,
              } as CSSProperties
            }
          >
            <button
              type="button"
              className="ui-focus-ring"
              data-active={column === active || undefined}
              data-tone={column.tone}
              onPointerEnter={() => {
                setChosen(column.id);
              }}
              onFocus={() => {
                setChosen(column.id);
              }}
              onClick={() => {
                setChosen(column.id);
              }}
            >
              <span className="columns-chart__well" aria-hidden="true">
                <span className="columns-chart__bar" />
              </span>
              <bdi className="columns-chart__label">{column.label}</bdi>
              <span className="columns-chart__tip">
                <strong>{column.label}</strong> <span>{column.text}</span>
              </span>
            </button>
          </li>
        ))}
        {average === undefined ? null : (
          <li
            className="columns-chart__average"
            style={
              {
                '--column': `${((average.value / maximum) * 100).toFixed(2)}%`,
              } as CSSProperties
            }
          >
            <span>{average.label}</span>
          </li>
        )}
      </ul>
    </div>
  );
}

export function Sparkline({ values }: { readonly values: readonly number[] }) {
  if (values.length < 2) return null;
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const points = values.map(
    (value, index) =>
      `${((index / (values.length - 1)) * 116 + 2).toFixed(1)},${(32 - ((value - low) / span) * 26).toFixed(1)}`,
  );
  const end = points.at(-1)?.split(',') ?? ['118', '16'];
  return (
    <svg className="sparkline" viewBox="0 0 122 38" aria-hidden="true">
      <polygon points={`2,38 ${points.join(' ')} 118,38`} />
      <polyline points={points.join(' ')} pathLength="1" />
      <circle cx={end[0]} cy={end[1]} r="3" />
    </svg>
  );
}
