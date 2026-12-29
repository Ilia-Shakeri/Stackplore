import type { CSSProperties } from 'react';

import type { PanelOptions, PanelReducer } from './panel-options';

export interface TrendPoint {
  readonly time: bigint;
  readonly interval: bigint;
  readonly timestamp: string;
  readonly value: number;
  readonly resourceId: string;
  readonly id: string;
}

export interface ChartSeries {
  readonly id: string;
  readonly points: readonly TrendPoint[];
  readonly paint: CSSProperties;
  readonly dash: string | undefined;
}

const slots = 8;
const neutrals = 2;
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

function hash(resourceId: string) {
  let value = 2166136261;
  for (const character of resourceId)
    value = Math.imul(value ^ character.charCodeAt(0), 16777619) >>> 0;
  return value;
}

/**
 * Each resource prefers one stable color slot. A resource whose slot is taken moves to the
 * next free one, so the first eight series never share a color. Two neutral tones follow, and
 * every series after the eighth also changes dash. Series that share a color, including one
 * picked by hand, never share a dash until the patterns run out. Forced colors use one color,
 * so there each series takes its own pattern.
 */
export function buildSeries(points: readonly TrendPoint[], options: PanelOptions): ChartSeries[] {
  const groups = new Map<string, TrendPoint[]>();
  for (const point of points) {
    const group = groups.get(point.resourceId);
    if (group === undefined) groups.set(point.resourceId, [point]);
    else group.push(point);
  }
  const taken = new Set<number>();
  const nextDash = new Map<string, number>();
  return [...groups]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([id, group], index) => {
      const round = Math.floor(index / slots);
      if (index % slots === 0) taken.clear();
      let slot = hash(id) % slots;
      while (taken.has(slot)) slot = (slot + 1) % slots;
      taken.add(slot);
      const automatic =
        index >= slots && index < slots + neutrals
          ? `var(--chart-neutral-${String(index - slots + 1)})`
          : `var(--chart-${options.scheme}-${String(slot + 1)})`;
      const color = options.colors[id] ?? automatic;
      const dash = Math.max(round, nextDash.get(color) ?? 0);
      nextDash.set(color, dash + 1);
      const paint = {
        color,
        '--trend-contrast-dash': lineStyles[index % lineStyles.length],
      };
      return { id, points: group, paint, dash: lineStyles[dash % lineStyles.length] };
    });
}

export function reduceSeries(points: readonly TrendPoint[], reducer: PanelReducer) {
  const values = points.map((point) => point.value);
  if (values.length === 0) return 0;
  if (reducer === 'max') return Math.max(...values);
  if (reducer === 'min') return Math.min(...values);
  if (reducer === 'mean') return values.reduce((sum, value) => sum + value, 0) / values.length;
  return values.at(-1) ?? 0;
}

export function axisMaximum(peak: number) {
  if (peak <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  if (magnitude === 0) return peak;
  const step =
    [1, 1.5, 2, 2.5, 3, 5, 7.5, 10].find((candidate) => candidate * magnitude >= peak) ?? 10;
  return step * magnitude || peak;
}

export function thresholdTone(value: number, options: PanelOptions) {
  if (options.critical !== null && value >= options.critical) return 'critical';
  if (options.warning !== null && value >= options.warning) return 'warning';
  return undefined;
}

/** Monotone cubic sampling: a smooth line that never overshoots an observed value. */
export function smoothPath(points: readonly (readonly [number, number])[]) {
  const count = points.length;
  if (count < 3) return points;
  const slopes: number[] = [];
  for (let index = 0; index < count - 1; index += 1) {
    const [x0, y0] = points[index] ?? [0, 0];
    const [x1, y1] = points[index + 1] ?? [0, 0];
    slopes.push(x1 === x0 ? 0 : (y1 - y0) / (x1 - x0));
  }
  const tangents = points.map((_, index) => {
    const before = slopes[index - 1];
    const after = slopes[index];
    if (before === undefined) return after ?? 0;
    if (after === undefined) return before;
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });
  const sampled: (readonly [number, number])[] = [];
  for (let index = 0; index < count - 1; index += 1) {
    const [x0, y0] = points[index] ?? [0, 0];
    const [x1, y1] = points[index + 1] ?? [0, 0];
    const width = x1 - x0;
    const steps = Math.max(1, Math.min(10, Math.ceil(width / 6)));
    for (let step = 0; step < steps; step += 1) {
      const u = step / steps;
      sampled.push([
        x0 + width * u,
        (2 * u ** 3 - 3 * u ** 2 + 1) * y0 +
          (u ** 3 - 2 * u ** 2 + u) * width * (tangents[index] ?? 0) +
          (-2 * u ** 3 + 3 * u ** 2) * y1 +
          (u ** 3 - u ** 2) * width * (tangents[index + 1] ?? 0),
      ]);
    }
  }
  const last = points.at(-1);
  if (last !== undefined) sampled.push(last);
  return sampled;
}

export function compactResource(resourceId: string) {
  return resourceId.length > 18 ? `${resourceId.slice(0, 9)}…${resourceId.slice(-4)}` : resourceId;
}
