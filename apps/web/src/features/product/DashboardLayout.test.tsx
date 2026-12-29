import { fireEvent, render, screen, within, cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LocaleProvider } from '../../i18n';
import { BrowserDashboardLayout as DashboardLayout } from './DashboardLayout';

const key = 'stackplore.dashboard.layout.v1';
const show = (ownerKey: string | null = key, locale: 'en' | 'fa' = 'en') =>
  render(
    <LocaleProvider defaultLocale={locale} storageKey="dashboard-test">
      <DashboardLayout storageKey={ownerKey}>
        {['cpu', 'memory', 'restarts', 'received', 'sent'].map((name) => (
          <p key={name}>{name}</p>
        ))}
      </DashboardLayout>
    </LocaleProvider>,
  );
afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('dashboard layout', () => {
  it('offers recovery when all panels are hidden', () => {
    localStorage.setItem(
      key,
      JSON.stringify(Array.from({ length: 5 }, (_, id) => ({ id, visible: false, wide: false }))),
    );
    show();
    expect(screen.getByText('0 of 5 panels shown')).not.toBeNull();
    expect(screen.getByText(/All panels are hidden/u)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Restore panels' }));
    expect(screen.getByText('5 of 5 panels shown')).not.toBeNull();
    expect(screen.getByText('cpu')).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Restore panels' })).toBeNull();
  });
  it('does not reuse a different owner layout', () => {
    localStorage.setItem(
      'owner-first',
      JSON.stringify(
        Array.from({ length: 5 }, (_, id) => ({ id, visible: id !== 0, wide: false })),
      ),
    );
    const first = show('owner-first');
    expect(screen.queryByText('cpu')).toBeNull();
    first.unmount();
    const second = show('owner-second');
    expect(screen.getByText('cpu')).not.toBeNull();
    second.unmount();
    show(null);
    expect(screen.getByText('cpu')).not.toBeNull();
  });
  it('persists only bounded layout and supports reset', () => {
    const view = show();
    fireEvent.click(screen.getByText('Customize dashboard'));
    const item = screen.getAllByRole('listitem')[0];
    if (item === undefined) throw new Error('missing layout editor');
    fireEvent.click(within(item).getByRole('button', { name: 'Show panel', pressed: true }));
    expect(screen.queryByText('cpu')).toBeNull();
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    expect(stored).toEqual(expect.arrayContaining([{ id: 0, visible: false, wide: false }]));
    view.unmount();
    show();
    expect(screen.queryByText('cpu')).toBeNull();
    fireEvent.click(screen.getByText('Customize dashboard'));
    fireEvent.click(screen.getByText('Reset layout'));
    expect(screen.getByText('cpu')).not.toBeNull();
  });
  it('rejects malformed saved layouts and changes order and width', () => {
    localStorage.setItem(key, JSON.stringify([{ id: 0, visible: true, wide: false }]));
    const { container } = show();
    fireEvent.click(screen.getByText('Customize dashboard'));
    fireEvent.click(screen.getByRole('button', { name: /Move later:.*CPU/ }));
    expect(container.querySelector('.trend-grid')?.textContent.startsWith('memory')).toBe(true);
    const item = screen.getAllByRole('listitem')[0];
    if (item === undefined) throw new Error('missing layout editor');
    fireEvent.click(within(item).getByRole('button', { name: 'Full width', pressed: false }));
    expect(container.querySelector('.dashboard-panel--wide')?.textContent).toBe('memory');
  });
  it('moves a panel by dragging its handle and saves the order', () => {
    const { container } = show();
    const panels = () => [...container.querySelectorAll('.dashboard-panel')];
    const grip = panels()[0]?.querySelector('.dashboard-panel__grip');
    const last = panels()[4];
    if (grip === null || grip === undefined || last === undefined) throw new Error('missing panel');
    const dataTransfer = { effectAllowed: '', setData: () => {}, setDragImage: () => {} };
    fireEvent.dragStart(grip, { dataTransfer });
    fireEvent.dragOver(last, { dataTransfer });
    fireEvent.drop(last, { dataTransfer });
    expect(panels().map((panel) => panel.textContent)).toEqual([
      'memory',
      'restarts',
      'received',
      'sent',
      'cpu',
    ]);
    const stored = JSON.parse(localStorage.getItem(key) ?? '[]') as { id: number }[];
    expect(stored.map(({ id }) => id)).toEqual([1, 2, 3, 4, 0]);
  });
  it('transfers only panel settings after an explicit apply and saves for the recipient', () => {
    const first = show('owner-first');
    fireEvent.click(screen.getByText('Customize dashboard'));
    fireEvent.click(screen.getByRole('button', { name: /Move later:.*CPU/ }));
    const [memory, cpu] = screen.getAllByRole('listitem');
    if (!memory || !cpu) throw new Error('missing panel controls');
    fireEvent.click(within(memory).getByRole('button', { name: 'Full width' }));
    fireEvent.click(within(cpu).getByRole('button', { name: 'Show panel' }));
    const code = screen.getByRole<HTMLInputElement>('textbox', { name: 'Layout code' }).value;
    expect(code).toBe('v1-111-000-210-310-410');
    first.unmount();

    const second = show('owner-second');
    fireEvent.click(screen.getByText('Customize dashboard'));
    const input = screen.getByRole('textbox', { name: 'Layout code' });
    fireEvent.change(input, { target: { value: code } });
    expect(localStorage.getItem('owner-second')).toBeNull();
    expect(screen.getByText('cpu')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Apply layout code' }));
    expect(screen.getByText('Layout applied.')).not.toBeNull();
    expect(document.activeElement).toBe(input);
    expect(localStorage.getItem('owner-second')).toBe(localStorage.getItem('owner-first'));
    second.unmount();
    const { container } = show('owner-second');
    expect(screen.queryByText('cpu')).toBeNull();
    expect(container.querySelector('.dashboard-panel--wide')?.textContent).toBe('memory');
  });
  it('rejects malformed or oversized codes and allows discarding an edit', () => {
    show();
    fireEvent.click(screen.getByText('Customize dashboard'));
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Layout code' });
    const original = input.value;
    for (const value of [
      'v2-111-000-210-310-410',
      'v1-111-111-210-310-410',
      'v1-111-000-210-310-510',
      'v1-111-020-210-310-410',
      'v1-111-000-210-310',
      'v1-111-000-210-310-4100',
    ]) {
      fireEvent.change(input, { target: { value } });
      fireEvent.click(screen.getByRole('button', { name: 'Apply layout code' }));
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(screen.getByRole('alert').textContent).toContain('Invalid layout code');
      expect(localStorage.getItem(key)).toBeNull();
      expect(screen.getByText('cpu')).not.toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes to layout code' }));
    expect(input.value).toBe(original);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('preserves left-to-right codes and reports volatile changes in Persian', () => {
    show(null, 'fa');
    fireEvent.click(screen.getByText('شخصی‌سازی داشبورد'));
    const input = screen.getByRole('textbox', { name: 'کد چیدمان' });
    expect(input.getAttribute('dir')).toBe('ltr');
    fireEvent.change(input, { target: { value: 'v1-111-000-210-310-410' } });
    fireEvent.click(screen.getByRole('button', { name: 'اعمال کد چیدمان' }));
    expect(screen.queryByText('cpu')).toBeNull();
    expect(screen.getByText(/ذخیرهٔ مرورگر در دسترس نیست/u)).not.toBeNull();
  });
});
