import type { ProductMetricHistoryResult } from '@stackplore/api-client';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { EditableMetricTrend } from './EditableMetricTrend';
import { panelVisuals } from './panel-options';
import { LocaleProvider, useLocale, type Locale } from '../../i18n';

const ids = ['A', 'B', 'C'].map((letter) => `r1_${letter.repeat(43)}`);
const names = new Map(ids.map((id, index) => [id, ['Gateway', 'Checkout', 'Worker'][index] ?? '']));
const history: ProductMetricHistoryResult = {
  availability: 'available',
  completeness: 'complete',
  observed_at: '2026-08-16T09:00:00Z',
  items: ids.flatMap((resource, series) =>
    [10, 20, 30].map((minute) => ({
      id: `sample_${String(minute)}_${resource}`,
      resource_id: resource,
      name: 'cpu.usage.cores' as const,
      unit: 'cores' as const,
      value: series + minute / 10,
      sampled_at: new Date(Date.UTC(2026, 7, 16, 8, minute)).toISOString(),
      interval_seconds: 600,
      synthetic: true,
    })),
  ),
};
const key = 'stackplore.dashboard.panels.v1.visitor';

function Panel() {
  const locale = useLocale();
  return (
    <EditableMetricTrend
      history={history}
      metric="cpu.usage.cores"
      names={names}
      title="CPU trend"
      unit="cores"
      range={{ from: '2026-08-16T08:00:00Z', to: '2026-08-16T09:00:00Z' }}
      {...locale}
    />
  );
}
const show = (locale: Locale = 'en') =>
  render(
    <LocaleProvider defaultLocale={locale} storageKey="panel-editor-test">
      <Panel />
    </LocaleProvider>,
  );

beforeEach(() => {
  localStorage.clear();
});

describe('panel editor', () => {
  it('previews a change, saves it and restores it on the next visit', async () => {
    const user = userEvent.setup();
    const view = show();
    expect(view.container.querySelectorAll('.trend-plot-svg polyline')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Edit panel: CPU trend' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit panel' });
    const donut = within(dialog).getByRole('radio', { name: 'Donut' });
    await user.click(donut);
    expect(dialog.querySelectorAll('.donut__slice')).toHaveLength(3);
    expect(view.container.querySelector('.donut')).toBeNull();
    await user.type(within(dialog).getByRole('textbox', { name: 'Title' }), 'Share of CPU');
    await user.click(within(dialog).getByRole('radio', { name: 'Sunset' }));
    await user.click(within(dialog).getByRole('button', { name: 'Save panel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(screen.getByRole('heading', { name: 'Share of CPU' })).not.toBeNull();
    expect(JSON.parse(localStorage.getItem(key) ?? 'null')).toMatchObject({
      'cpu.usage.cores': { visual: 'donut', scheme: 'sunset', title: 'Share of CPU' },
    });
    view.unmount();
    const next = show();
    expect(next.container.querySelectorAll('.donut__slice')).toHaveLength(3);
  });

  it('discards a draft and returns to the default look', async () => {
    const user = userEvent.setup();
    const view = show();
    await user.click(screen.getByRole('button', { name: 'Edit panel: CPU trend' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: 'Stat' }));
    await user.click(within(dialog).getByRole('button', { name: 'Use default look' }));
    expect(
      within(dialog).getByRole<HTMLInputElement>('radio', { name: 'Time series' }).checked,
    ).toBe(true);
    await user.click(within(dialog).getByRole('radio', { name: 'Gauge' }));
    await user.click(within(dialog).getByRole('button', { name: 'Discard' }));
    expect(localStorage.getItem(key)).toBeNull();
    expect(view.container.querySelector('.trend-plot-svg')).not.toBeNull();
  });

  it.each(['en', 'fa'] as const)(
    'draws every visualization from the same samples in %s',
    async (locale) => {
      const user = userEvent.setup();
      show(locale);
      await user.click(
        screen
          .getAllByRole('button')
          .find((item) => item.className.includes('trend-edit')) as HTMLElement,
      );
      const dialog = await screen.findByRole('dialog');
      const choices = [...dialog.querySelectorAll<HTMLInputElement>('.visual-picker input')];
      expect(choices).toHaveLength(panelVisuals.length);
      const selectors = [
        '.trend-plot-svg polyline',
        '.trend-bar',
        '.columns-chart__bar',
        '.cell-meter',
        '.dial__value',
        '.donut__slice',
        '.heat tbody tr',
        '.sparkline',
      ];
      const counts = [3, 9, 3, 3, 3, 3, 3, 3];
      for (const [index, choice] of choices.entries()) {
        await user.click(choice);
        expect(
          dialog.querySelectorAll(`.panel-editor__preview ${selectors[index] ?? ''}`),
          panelVisuals[index],
        ).toHaveLength(counts[index] ?? 0);
      }
    },
  );

  it('marks readings over a threshold with text as well as color', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('button', { name: 'Edit panel: CPU trend' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('radio', { name: 'Stat' }));
    fireEvent.change(within(dialog).getByRole('spinbutton', { name: 'Critical (cores)' }), {
      target: { value: '5' },
    });
    const list = within(dialog).getByRole('list', { name: 'CPU trend. Latest' });
    expect(within(list).getAllByText('Critical')).toHaveLength(1);
  });

  it('ignores a damaged saved panel', () => {
    localStorage.setItem(key, JSON.stringify({ 'cpu.usage.cores': { visual: 'donut' } }));
    const { container } = show();
    expect(container.querySelector('.trend-plot-svg')).not.toBeNull();
  });
});
