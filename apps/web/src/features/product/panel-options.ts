import type { ProductMetricHistoryResult } from '@stackplore/api-client';

export type MetricName = ProductMetricHistoryResult['items'][number]['name'];

export const panelVisuals = [
  'timeseries',
  'bars',
  'columns',
  'bargauge',
  'gauge',
  'donut',
  'heatmap',
  'stat',
] as const;
export const panelSchemes = ['vivid', 'lagoon', 'sunset', 'mono'] as const;
export const panelCurves = ['linear', 'smooth', 'step'] as const;
export const panelReducers = ['last', 'mean', 'max', 'min'] as const;
export const panelSurfaces = ['paper', 'ink', 'mist'] as const;

export type PanelVisualKind = (typeof panelVisuals)[number];
export type PanelScheme = (typeof panelSchemes)[number];
export type PanelReducer = (typeof panelReducers)[number];

export interface PanelOptions {
  readonly visual: PanelVisualKind;
  readonly title: string;
  readonly scheme: PanelScheme;
  readonly curve: (typeof panelCurves)[number];
  readonly fill: number;
  readonly lineWidth: number;
  readonly stacked: boolean;
  readonly hatch: boolean;
  readonly points: boolean;
  readonly grid: boolean;
  readonly average: boolean;
  readonly legend: boolean;
  readonly reducer: PanelReducer;
  readonly decimals: number | null;
  readonly surface: (typeof panelSurfaces)[number];
  readonly warning: number | null;
  readonly critical: number | null;
  readonly colors: Readonly<Record<string, string>>;
}

/** An unconfigured chart draws straight lines between observed points. */
export const plainPanelOptions: PanelOptions = {
  visual: 'timeseries',
  title: '',
  scheme: 'vivid',
  curve: 'linear',
  fill: 24,
  lineWidth: 2,
  stacked: true,
  hatch: false,
  points: false,
  grid: true,
  average: false,
  legend: true,
  reducer: 'last',
  decimals: null,
  surface: 'paper',
  warning: null,
  critical: null,
  colors: {},
};

const starters: Partial<Record<MetricName, Partial<PanelOptions>>> = {
  'cpu.usage.cores': { points: true },
  'memory.usage.bytes': { visual: 'bars', scheme: 'lagoon' },
  'restart.count': { visual: 'columns', scheme: 'sunset', hatch: true, average: true },
  'network.receive.bytes_total': { fill: 0, points: true, lineWidth: 2.5 },
  'network.send.bytes_total': { visual: 'heatmap', scheme: 'lagoon' },
};

export function defaultPanelOptions(metric: MetricName): PanelOptions {
  return { ...plainPanelOptions, curve: 'smooth', ...starters[metric] };
}

export const panelTitleLimit = 60;
const colorLimit = 24;
const bounded = (value: unknown, minimum: number, maximum: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum;
const member = <Value extends string>(options: readonly Value[], value: unknown): value is Value =>
  options.some((option) => option === value);
const optionalNumber = (value: unknown): value is number | null =>
  value === null || bounded(value, 0, 1e15);

/** Browser storage is untrusted input: one invalid field rejects the saved panel. */
export function parsePanelOptions(value: unknown): PanelOptions | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const item = value as Record<string, unknown>;
  const flags = ['stacked', 'hatch', 'points', 'grid', 'average', 'legend'] as const;
  if (
    Object.keys(item).length !== Object.keys(plainPanelOptions).length ||
    !member(panelVisuals, item.visual) ||
    typeof item.title !== 'string' ||
    item.title.length > panelTitleLimit ||
    !member(panelSchemes, item.scheme) ||
    !member(panelCurves, item.curve) ||
    !bounded(item.fill, 0, 80) ||
    !bounded(item.lineWidth, 1, 6) ||
    flags.some((flag) => typeof item[flag] !== 'boolean') ||
    !member(panelReducers, item.reducer) ||
    !(
      item.decimals === null ||
      (bounded(item.decimals, 0, 4) && Number.isInteger(item.decimals))
    ) ||
    !member(panelSurfaces, item.surface) ||
    !optionalNumber(item.warning) ||
    !optionalNumber(item.critical) ||
    typeof item.colors !== 'object' ||
    item.colors === null
  )
    return undefined;
  const colors = Object.entries(item.colors);
  if (
    colors.length > colorLimit ||
    colors.some(
      ([id, color]) =>
        id.length > 128 || typeof color !== 'string' || !/^#[0-9a-f]{6}$/iu.test(color),
    )
  )
    return undefined;
  return value as PanelOptions;
}

export function withSeriesColor(options: PanelOptions, id: string, color: string | null) {
  const entries = Object.entries(options.colors).filter(([key]) => key !== id);
  if (color !== null) entries.push([id, color]);
  return { ...options, colors: Object.fromEntries(entries.slice(-colorLimit)) };
}
