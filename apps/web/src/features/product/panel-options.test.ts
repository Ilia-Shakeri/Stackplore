import { describe, expect, it } from 'vitest';

import {
  axisMaximum,
  buildSeries,
  reduceSeries,
  smoothPath,
  thresholdTone,
  type TrendPoint,
} from './chart-series';
import {
  defaultPanelOptions,
  parsePanelOptions,
  plainPanelOptions,
  withSeriesColor,
} from './panel-options';

const point = (resourceId: string, value: number, index = 0): TrendPoint => ({
  id: `${resourceId}-${String(index)}`,
  resourceId,
  value,
  time: BigInt(index),
  interval: 1n,
  timestamp: '2026-08-16T08:00:00Z',
});

describe('panel options', () => {
  it('accepts its own output and rejects any malformed field', () => {
    const options = withSeriesColor(defaultPanelOptions('restart.count'), 'r1', '#12ab9f');
    expect(parsePanelOptions(JSON.parse(JSON.stringify(options)))).toEqual(options);
    for (const change of [
      { visual: 'pie' },
      { fill: 900 },
      { lineWidth: 0 },
      { decimals: 1.5 },
      { warning: -1 },
      { critical: Number.NaN },
      { title: 'x'.repeat(61) },
      { grid: 'yes' },
      { colors: { r1: 'url(https://example.invalid)' } },
      { extra: true },
    ])
      expect(parsePanelOptions({ ...options, ...change }), JSON.stringify(change)).toBeUndefined();
    expect(parsePanelOptions(null)).toBeUndefined();
  });

  it('sets, replaces and clears one resource color', () => {
    const first = withSeriesColor(plainPanelOptions, 'a', '#111111');
    const second = withSeriesColor(first, 'a', '#222222');
    expect(second.colors).toEqual({ a: '#222222' });
    expect(withSeriesColor(second, 'a', null).colors).toEqual({});
  });
});

describe('chart series', () => {
  it('gives ten resources ten colors and honors a chosen color', () => {
    const points = Array.from({ length: 10 }, (_, index) => point(`resource_${String(index)}`, 1));
    const colors = buildSeries(points, plainPanelOptions).map(({ paint }) => paint.color);
    expect(new Set(colors).size).toBe(10);
    const chosen = withSeriesColor(plainPanelOptions, 'resource_3', '#abcdef');
    expect(buildSeries(points, chosen).find(({ id }) => id === 'resource_3')?.paint.color).toBe(
      '#abcdef',
    );
  });

  it('gives series that share a hand-picked color different line patterns', () => {
    const points = Array.from({ length: 12 }, (_, index) =>
      point(`resource_${String(index).padStart(2, '0')}`, 1),
    );
    const colors = Object.fromEntries(points.map(({ resourceId }) => [resourceId, '#abcdef']));
    const same = buildSeries(points.slice(0, 10), { ...plainPanelOptions, colors });
    expect(new Set(same.map(({ dash }) => dash)).size).toBe(10);
    const automatic = buildSeries(points, plainPanelOptions);
    const strokes = automatic.map(({ paint, dash }) => `${String(paint.color)}/${String(dash)}`);
    expect(new Set(strokes).size).toBe(12);
  });

  it('calculates one value and its threshold state', () => {
    const points = [4, 1, 7, 2].map((value, index) => point('a', value, index));
    expect(reduceSeries(points, 'last')).toBe(2);
    expect(reduceSeries(points, 'mean')).toBe(3.5);
    expect(reduceSeries(points, 'max')).toBe(7);
    expect(reduceSeries(points, 'min')).toBe(1);
    const limits = { ...plainPanelOptions, warning: 3, critical: 6 };
    expect(thresholdTone(2, limits)).toBeUndefined();
    expect(thresholdTone(3, limits)).toBe('warning');
    expect(thresholdTone(6, limits)).toBe('critical');
    expect(axisMaximum(0)).toBe(1);
    expect(axisMaximum(2528)).toBe(3000);
  });

  it('smooths through every observation without overshooting', () => {
    const observed = [
      [0, 10],
      [50, 80],
      [100, 80],
      [150, 5],
    ] as const;
    const curve = smoothPath(observed);
    for (const [x, y] of observed)
      expect(curve.some(([px, py]) => Math.abs(px - x) < 1e-6 && Math.abs(py - y) < 1e-6)).toBe(
        true,
      );
    for (const [, y] of curve) {
      expect(y).toBeGreaterThanOrEqual(5 - 1e-6);
      expect(y).toBeLessThanOrEqual(80 + 1e-6);
    }
  });
});
