import type { ProductMetricHistoryResult, ProductMetricSample } from '@stackplore/api-client';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MetricTrend, type MetricTrendRange } from './MetricTrend';
import { LocaleProvider, useLocale } from '../../i18n';

const resource = `r1_${'A'.repeat(43)}`;
const secondResource = `r1_${'B'.repeat(43)}`;
const sample = (minute: number, value: number, resourceId = resource): ProductMetricSample => ({
  id: `sample_${String(minute)}_${resourceId}`,
  resource_id: resourceId,
  name: 'cpu.usage.cores',
  unit: 'cores',
  value,
  sampled_at: new Date(Date.UTC(2026, 7, 16, 8, minute)).toISOString(),
  interval_seconds: 60,
  synthetic: true,
});
const history = (items: ProductMetricSample[]): ProductMetricHistoryResult => ({
  availability: 'available',
  completeness: 'complete',
  observed_at: '2026-08-16T09:00:00Z',
  items,
});
const hour: MetricTrendRange = {
  from: '2026-08-16T08:00:00Z',
  to: '2026-08-16T09:00:00Z',
};

function Harness({
  data,
  range = hour,
}: {
  readonly data: ProductMetricHistoryResult;
  readonly range?: MetricTrendRange;
}) {
  const locale = useLocale();
  return (
    <MetricTrend
      history={data}
      metric="cpu.usage.cores"
      title="CPU"
      unit="cores"
      range={range}
      {...locale}
    />
  );
}
function show(data: ProductMetricHistoryResult, range = hour) {
  return render(
    <LocaleProvider defaultLocale="en" storageKey="metric-trend-test">
      <Harness data={data} range={range} />
    </LocaleProvider>,
  );
}

describe('metric trend evidence', () => {
  it('uses the full requested window and leaves gaps between sparse observations', () => {
    const range = {
      from: '2026-08-16T02:00:00Z',
      to: '2026-08-16T08:00:00Z',
    };
    const observed = [sample(-12, 1), sample(-11, 2), sample(-3, 3), sample(-2, 4)];
    const { container } = show(history([...observed, sample(0, 5)]), range);
    const segments = [...container.querySelectorAll('svg[role="img"] polyline')].map((line) =>
      line
        .getAttribute('points')
        ?.split(' ')
        .map((point) => Number(point.split(',')[0])),
    );
    expect(segments).toEqual([
      [309.33, 310.22],
      [317.33, 318.22],
    ]);
    expect(
      [...container.querySelectorAll('.trend-time-axis time')].map((time) =>
        time.getAttribute('datetime'),
      ),
    ).toEqual([range.from, range.to]);
    expect(
      [...container.querySelectorAll('tbody time')].map((time) => time.getAttribute('datetime')),
    ).toEqual(observed.map((point) => point.sampled_at));
    expect(screen.getAllByText('4 cores')).toHaveLength(2);
  });
  it('uses the singular unit on the CPU axis, readout and table for one core', () => {
    const { container } = show(history([sample(0, 0.5), sample(1, 1)]));
    expect(container.querySelector('.trend-plot-scale span')?.textContent).toBe('1 core');
    expect(container.querySelector('.trend-summary strong')?.textContent).toBe('1 core');
    expect(within(screen.getByRole('table', { hidden: true })).getByText('1 core')).not.toBeNull();
    expect(screen.queryByText('1 cores')).toBeNull();
  });
  it('shows observations with no known coverage as individual points', () => {
    const { container } = show(
      history([sample(0, 1), sample(1, 2)].map((point) => ({ ...point, interval_seconds: 0 }))),
    );
    expect(container.querySelectorAll('svg[role="img"] circle')).toHaveLength(2);
    expect(container.querySelector('svg[role="img"] polyline')).toBeNull();
  });
  it('places points inside a sub-millisecond window and excludes its upper boundary', () => {
    const range = {
      from: '2026-08-16T08:00:00.000001Z',
      to: '2026-08-16T08:00:00.000003Z',
    };
    const { container } = show(
      history([
        { ...sample(0, 1), sampled_at: '2026-08-16T08:00:00.000002Z' },
        { ...sample(1, 2), sampled_at: range.to },
      ]),
      range,
    );
    expect(container.querySelector('svg[role="img"] circle')?.getAttribute('cx')).toBe('160');
    expect(container.querySelectorAll('tbody time')).toHaveLength(1);
  });
  it('keeps resources separate at both aligned and different observation times', () => {
    const { container } = show(
      history([
        sample(0, 2),
        sample(0, 5, secondResource),
        sample(1, 3),
        { ...sample(1, 7, secondResource), sampled_at: '2026-08-16T08:00:30Z' },
      ]),
    );
    expect(container.querySelectorAll('svg[role="img"] polyline')).toHaveLength(2);
    expect(screen.getByRole('list', { name: 'Resource' })).not.toBeNull();
    expect(screen.getByText('2 resource series')).not.toBeNull();
    const table = screen.getByRole('table', { hidden: true });
    expect(within(table).queryByText('10 cores')).toBeNull();
    expect(within(table).getAllByRole('row', { hidden: true })).toHaveLength(5);
    expect(within(table).getAllByText(resource)).toHaveLength(2);
    expect(within(table).getAllByText(secondResource)).toHaveLength(2);
  });
  it('inspects an actual observation through the native sample control', () => {
    const observed = [sample(0, 1), sample(1, 2), sample(5, 3)];
    const { container } = show(history(observed));
    const control = screen.getByRole('slider', { name: 'Browse observations' });
    expect(control.getAttribute('aria-valuetext')).toContain('3 cores');
    fireEvent.focus(control);
    expect(container.querySelector('.trend-observation time')?.getAttribute('datetime')).toBe(
      observed[2]?.sampled_at,
    );
    fireEvent.change(control, { target: { value: '1' } });
    expect(control.getAttribute('aria-valuetext')).toContain('2 cores');
    expect(container.querySelector('.trend-crosshair')).not.toBeNull();
    expect(container.querySelector('.trend-observation time')?.getAttribute('datetime')).toBe(
      observed[1]?.sampled_at,
    );
    fireEvent.keyDown(control, { key: 'Escape' });
    expect(container.querySelector('.trend-crosshair')).toBeNull();
  });
  it('shows the nearby observed point on hover and leaves gaps empty', () => {
    const observed = [sample(0, 1), sample(30, 2), sample(59, 3)];
    const { container } = show(history(observed));
    const plot = screen.getByRole('img', { name: 'CPU' });
    vi.spyOn(plot, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 96));

    fireEvent.pointerMove(plot, { pointerType: 'mouse', clientX: 160, clientY: 48 });
    expect(container.querySelector('.trend-observation time')?.getAttribute('datetime')).toBe(
      observed[1]?.sampled_at,
    );
    fireEvent.pointerMove(plot, { pointerType: 'mouse', clientX: 80, clientY: 48 });
    expect(container.querySelector('.trend-crosshair')).toBeNull();
  });
  it('shows only observations recorded at the shared cursor time', () => {
    const { container } = show(
      history([
        sample(0, 2),
        sample(0, 5, secondResource),
        sample(1, 3),
        { ...sample(1, 7, secondResource), sampled_at: '2026-08-16T08:00:30Z' },
      ]),
    );
    const slider = screen.getByRole('slider', { name: 'Browse observations' });
    const firstSeries = screen.getByRole('button', { name: resource });
    const secondSeries = screen.getByRole('button', { name: secondResource });
    expect(firstSeries.querySelector('data')?.getAttribute('value')).toBe('3');
    expect(secondSeries.querySelector('data')?.getAttribute('value')).toBe('7');

    fireEvent.change(slider, { target: { value: '0' } });
    expect(container.querySelectorAll('.trend-crosshair circle')).toHaveLength(2);
    expect(firstSeries.querySelector('data')?.getAttribute('value')).toBe('2');
    expect(secondSeries.querySelector('data')?.getAttribute('value')).toBe('5');

    fireEvent.change(slider, { target: { value: '1' } });
    expect(container.querySelectorAll('.trend-crosshair circle')).toHaveLength(1);
    expect(firstSeries.querySelector('data')).toBeNull();
    expect(firstSeries.querySelector('abbr')?.getAttribute('title')).toBe(
      'No observation at this time',
    );
    expect(secondSeries.querySelector('data')?.getAttribute('value')).toBe('7');
    fireEvent.click(screen.getByRole('button', { name: 'Clear selected observation' }));
    expect(container.querySelector('.trend-crosshair')).toBeNull();
    expect(firstSeries.querySelector('data')?.getAttribute('value')).toBe('3');
  });
  it('preserves the other resource readings at the cursor when one line is isolated', () => {
    const { container } = show(
      history([
        sample(0, 2),
        sample(1, 3),
        sample(0, 5, secondResource),
        sample(2, 7, secondResource),
      ]),
    );
    const firstSeries = screen.getByRole('button', { name: resource });
    const secondSeries = screen.getByRole('button', { name: secondResource });
    const slider = screen.getByRole('slider', { name: 'Browse observations' });

    fireEvent.click(firstSeries);
    fireEvent.change(slider, { target: { value: '0' } });

    expect(container.querySelectorAll('svg[role="img"] g[data-resource-id]')).toHaveLength(1);
    expect(container.querySelectorAll('.trend-crosshair circle')).toHaveLength(1);
    expect(firstSeries.querySelector('data')?.getAttribute('value')).toBe('2');
    expect(secondSeries.querySelector('data')?.getAttribute('value')).toBe('5');

    fireEvent.change(slider, { target: { value: '1' } });
    expect(secondSeries.querySelector('abbr')?.getAttribute('title')).toBe(
      'No observation at this time',
    );
  });
  it('matches the bounded high-contrast stroke on each line to its legend swatch', () => {
    const { container } = show(
      history([
        sample(0, 2),
        sample(1, 3),
        sample(0, 5, secondResource),
        sample(1, 7, secondResource),
      ]),
    );
    const getPattern = (id: string) => {
      const swatch = screen.getByRole('button', { name: id }).querySelector('svg');
      const plotted = container.querySelector<SVGGElement>(`g[data-resource-id="${id}"]`);
      const pattern = swatch?.style.getPropertyValue('--trend-contrast-dash');
      expect(plotted?.style.getPropertyValue('--trend-contrast-dash')).toBe(pattern);
      return pattern;
    };

    expect(getPattern(resource)).toBe('none');
    expect(getPattern(secondResource)).toBe('2 3');
  });
  it('distinguishes repeated colors and keeps the selected stroke when isolated', () => {
    const ids = Array.from({ length: 10 }, (_, index) => `r1_${String(index).padStart(43, 'A')}`);
    const samples = ids.flatMap((id, index) => [sample(0, index, id), sample(1, index + 1, id)]);
    const { container } = show(history(samples));
    const strokes = new Set<string>();
    const patterns = new Set<string>();
    for (const id of ids) {
      const swatch = screen.getByRole('button', { name: id }).querySelector('svg');
      const line = container.querySelector<SVGGElement>(`g[data-resource-id="${id}"]`);
      const dash = line?.querySelector('polyline')?.getAttribute('stroke-dasharray');
      const pattern = line?.style.getPropertyValue('--trend-contrast-dash') ?? '';
      expect(swatch?.style.color).toBe(line?.style.color);
      expect(swatch?.querySelector('polyline')?.getAttribute('stroke-dasharray')).toBe(dash);
      expect(swatch?.style.getPropertyValue('--trend-contrast-dash')).toBe(pattern);
      strokes.add([line?.style.color, dash].join('/'));
      patterns.add(pattern);
    }
    expect(strokes.size).toBe(ids.length);
    expect(patterns.size).toBe(ids.length);
    const dashed = container.querySelector('button polyline[stroke-dasharray="2 3"]');
    const button = dashed?.closest('button');
    if (!button) throw new Error('Missing dashed series');
    fireEvent.click(button);
    const isolated = container.querySelector('.trend-plot-svg polyline');
    expect(isolated?.getAttribute('stroke-dasharray')).toBe('2 3');
  });
  it('focuses a chart series without hiding any observations from the data table', () => {
    const { container } = show(history([sample(0, 1), sample(1, 2), sample(0, 5, secondResource)]));
    const legend = screen.getByRole('list', { name: 'Resource' });
    const focus = within(legend).getByRole('button', { name: secondResource });
    fireEvent.click(focus);
    expect(focus.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelectorAll('svg[role="img"] g[data-resource-id]')).toHaveLength(1);
    expect(
      container
        .querySelector('svg[role="img"] g[data-resource-id]')
        ?.getAttribute('data-resource-id'),
    ).toBe(secondResource);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    fireEvent.click(within(legend).getByRole('button', { name: 'All series' }));
    expect(container.querySelectorAll('svg[role="img"] g[data-resource-id]')).toHaveLength(2);
  });
  it('keeps a resource color when another series arrives earlier', () => {
    const { container, rerender } = show(history([sample(1, 1), sample(2, 2)]));
    const color = container.querySelector<SVGGElement>('g[data-resource-id]')?.style.color;
    expect(color).toBeTruthy();
    rerender(
      <LocaleProvider defaultLocale="en" storageKey="metric-trend-test">
        <Harness data={history([sample(0, 3, secondResource), sample(1, 1), sample(2, 2)])} />
      </LocaleProvider>,
    );
    expect(
      container.querySelector<SVGGElement>(`g[data-resource-id="${resource}"]`)?.style.color,
    ).toBe(color);
    expect(container.querySelector('svg[role="img"] polyline')?.getAttribute('vector-effect')).toBe(
      'non-scaling-stroke',
    );
  });
  it('does not plot denied data and keeps partial evidence visibly distinct', () => {
    const { container, rerender } = show({
      ...history([]),
      availability: 'permission_denied',
      reason_code: 'provider.denied',
    });
    expect(container.querySelector('polyline')).toBeNull();
    expect(screen.getByText('Access denied')).not.toBeNull();
    rerender(
      <LocaleProvider defaultLocale="en" storageKey="metric-trend-test">
        <Harness
          data={{
            ...history([sample(0, 1)]),
            completeness: 'partial',
            reason_code: 'metric.partial',
          }}
        />
      </LocaleProvider>,
    );
    expect(screen.getByText('Partial observation')).not.toBeNull();
    expect(container.querySelector('circle')).not.toBeNull();
  });
});
