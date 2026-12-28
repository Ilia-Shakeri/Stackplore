import { Button, Dialog, DialogContent, Input } from '@stackplore/ui';
import {
  ChartArea,
  ChartColumn,
  ChartColumnStacked,
  ChartNoAxesGantt,
  ChartPie,
  Gauge,
  Grid3x3,
  Hash,
  RotateCw,
} from '@stackplore/ui/icons';
import { useId, useState, type CSSProperties, type ReactNode } from 'react';

import { MetricTrend, type MetricTrendProps } from './MetricTrend';
import './panel-editor.css';
import {
  defaultPanelOptions,
  panelCurves,
  panelReducers,
  panelSchemes,
  panelSurfaces,
  panelTitleLimit,
  panelVisuals,
  withSeriesColor,
  type PanelOptions,
} from './panel-options';

const visualIcons = {
  timeseries: ChartArea,
  bars: ChartColumnStacked,
  columns: ChartColumn,
  bargauge: ChartNoAxesGantt,
  gauge: Gauge,
  donut: ChartPie,
  heatmap: Grid3x3,
  stat: Hash,
} as const;

export function PanelEditor({
  onClose,
  onSave,
  saved,
  ...chart
}: Omit<MetricTrendProps, 'action' | 'options'> & {
  readonly onClose: () => void;
  readonly onSave: (options: PanelOptions | null) => boolean;
  readonly saved: PanelOptions;
}) {
  const { t } = chart;
  const [draft, setDraft] = useState(saved);
  const [unsaved, setUnsaved] = useState(false);
  const set = (change: Partial<PanelOptions>) => {
    setDraft((current) => ({ ...current, ...change }));
  };
  const visual = draft.visual;
  const timePlot = visual === 'timeseries' || visual === 'bars';
  const resources = [
    ...new Set(
      chart.history.items
        .filter((sample) => sample.name === chart.metric)
        .map((sample) => sample.resource_id),
    ),
  ].sort((left, right) => left.localeCompare(right));

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="panel-editor"
        title={t('panel.editor.title')}
        description={t('panel.editor.description')}
        closeLabel={t('panel.editor.close')}
        onOpenAutoFocus={(event) => {
          // Start at the visualization choice, not inside the preview.
          const choice = document.querySelector<HTMLInputElement>('.visual-picker input:checked');
          if (choice === null) return;
          event.preventDefault();
          choice.focus();
        }}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(defaultPanelOptions(chart.metric));
              }}
            >
              <RotateCw aria-hidden="true" />
              {t('panel.editor.reset')}
            </Button>
            {unsaved ? <p role="status">{t('dashboard.notSaved')}</p> : null}
            <Button variant="outline" onClick={onClose}>
              {t('panel.editor.discard')}
            </Button>
            <Button
              onClick={() => {
                if (onSave(draft)) onClose();
                else setUnsaved(true);
              }}
            >
              {t('panel.editor.save')}
            </Button>
          </>
        }
      >
        <div className="panel-editor__layout">
          <div
            className="panel-editor__preview"
            role="group"
            aria-label={t('panel.editor.preview')}
          >
            <MetricTrend {...chart} options={draft} />
          </div>
          <div className="panel-editor__options">
            <fieldset className="visual-picker">
              <legend>{t('panel.visual')}</legend>
              {panelVisuals.map((option) => {
                const Icon = visualIcons[option];
                return (
                  <label key={option}>
                    <input
                      type="radio"
                      name="panel-visual"
                      checked={visual === option}
                      onChange={() => {
                        set({ visual: option });
                      }}
                    />
                    <Icon aria-hidden="true" />
                    <span>{t(`panel.visual.${option}`)}</span>
                  </label>
                );
              })}
            </fieldset>

            <Section title={t('panel.section.general')}>
              <Row label={t('panel.title')}>
                {(id) => (
                  <Input
                    id={id}
                    maxLength={panelTitleLimit}
                    placeholder={chart.title}
                    value={draft.title}
                    onChange={(event) => {
                      set({ title: event.target.value });
                    }}
                  />
                )}
              </Row>
              <Segmented
                label={t('panel.surface')}
                name="panel-surface"
                options={panelSurfaces.map((value) => [value, t(`panel.surface.${value}`)])}
                value={draft.surface}
                onChange={(surface) => {
                  set({ surface });
                }}
              />
            </Section>

            <Section title={t('panel.section.color')}>
              <fieldset className="scheme-picker">
                <legend>{t('panel.scheme')}</legend>
                {panelSchemes.map((scheme) => (
                  <label key={scheme}>
                    <input
                      type="radio"
                      name="panel-scheme"
                      checked={draft.scheme === scheme}
                      onChange={() => {
                        set({ scheme });
                      }}
                    />
                    <span className="scheme-picker__swatches" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((slot) => (
                        <i
                          key={slot}
                          style={
                            {
                              '--swatch': `var(--chart-${scheme}-${String(slot)})`,
                            } as CSSProperties
                          }
                        />
                      ))}
                    </span>
                    <span>{t(`panel.scheme.${scheme}`)}</span>
                  </label>
                ))}
              </fieldset>
              {visual === 'heatmap' ? null : (
                <details className="series-colors">
                  <summary>{t('panel.seriesColors')}</summary>
                  <ul>
                    {resources.map((id) => (
                      <SeriesColor
                        key={id}
                        color={draft.colors[id]}
                        name={chart.names?.get(id) ?? id}
                        resetLabel={t('panel.seriesColors.auto')}
                        onChange={(color) => {
                          setDraft((current) => withSeriesColor(current, id, color));
                        }}
                      />
                    ))}
                  </ul>
                </details>
              )}
            </Section>

            {timePlot || visual === 'columns' ? (
              <Section title={t('panel.section.style')}>
                {visual === 'timeseries' ? (
                  <>
                    <Segmented
                      label={t('panel.curve')}
                      name="panel-curve"
                      options={panelCurves.map((value) => [value, t(`panel.curve.${value}`)])}
                      value={draft.curve}
                      onChange={(curve) => {
                        set({ curve });
                      }}
                    />
                    <Slider
                      label={t('panel.lineWidth')}
                      minimum={1}
                      maximum={6}
                      step={0.5}
                      value={draft.lineWidth}
                      onChange={(lineWidth) => {
                        set({ lineWidth });
                      }}
                    />
                    <Slider
                      label={t('panel.fill')}
                      minimum={0}
                      maximum={80}
                      step={4}
                      value={draft.fill}
                      onChange={(fill) => {
                        set({ fill });
                      }}
                    />
                    <Toggle
                      label={t('panel.points')}
                      checked={draft.points}
                      onChange={(points) => {
                        set({ points });
                      }}
                    />
                  </>
                ) : null}
                {visual === 'bars' ? (
                  <Toggle
                    label={t('panel.stacked')}
                    checked={draft.stacked}
                    onChange={(stacked) => {
                      set({ stacked });
                    }}
                  />
                ) : null}
                {visual === 'bars' || visual === 'columns' ? (
                  <Toggle
                    label={t('panel.hatch')}
                    checked={draft.hatch}
                    onChange={(hatch) => {
                      set({ hatch });
                    }}
                  />
                ) : null}
                <Toggle
                  label={t('panel.grid')}
                  checked={draft.grid}
                  onChange={(grid) => {
                    set({ grid });
                  }}
                />
                {(timePlot && !(visual === 'bars' && draft.stacked)) || visual === 'columns' ? (
                  <Toggle
                    label={t('panel.averageLine')}
                    checked={draft.average}
                    onChange={(average) => {
                      set({ average });
                    }}
                  />
                ) : null}
                {timePlot ? (
                  <Toggle
                    label={t('panel.legend')}
                    checked={draft.legend}
                    onChange={(legend) => {
                      set({ legend });
                    }}
                  />
                ) : null}
              </Section>
            ) : null}

            <Section title={t('panel.section.values')}>
              {timePlot || visual === 'heatmap' ? null : (
                <Segmented
                  label={t('panel.reducer')}
                  name="panel-reducer"
                  options={panelReducers.map((value) => [value, t(`panel.reducer.${value}`)])}
                  value={draft.reducer}
                  onChange={(reducer) => {
                    set({ reducer });
                  }}
                />
              )}
              <Segmented
                label={t('panel.decimals')}
                name="panel-decimals"
                options={(['auto', '0', '1', '2', '3'] as const).map((value) => [
                  value,
                  value === 'auto' ? t('panel.decimals.auto') : chart.formatNumber(Number(value)),
                ])}
                value={draft.decimals === null ? 'auto' : String(draft.decimals)}
                onChange={(value) => {
                  set({ decimals: value === 'auto' ? null : Number(value) });
                }}
              />
              {visual === 'donut' || visual === 'heatmap' ? null : (
                <div className="threshold-fields">
                  {(['warning', 'critical'] as const).map((level) => (
                    <Row key={level} label={`${t(`panel.${level}`)} (${chart.unit})`}>
                      {(id) => (
                        <Input
                          id={id}
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          value={draft[level] ?? ''}
                          onChange={(event) => {
                            const value = event.target.valueAsNumber;
                            set({
                              [level]:
                                Number.isFinite(value) && value >= 0 && value <= 1e15
                                  ? value
                                  : null,
                            });
                          }}
                        />
                      )}
                    </Row>
                  ))}
                </div>
              )}
            </Section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Section({ children, title }: { readonly children: ReactNode; readonly title: string }) {
  return (
    <section className="panel-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

function Row({
  children,
  label,
}: {
  readonly children: (id: string) => ReactNode;
  readonly label: string;
}) {
  const id = useId();
  return (
    <div className="panel-row">
      <label htmlFor={id}>{label}</label>
      {children(id)}
    </div>
  );
}

function Segmented<Value extends string>({
  label,
  name,
  onChange,
  options,
  value,
}: {
  readonly label: string;
  readonly name: string;
  readonly onChange: (value: Value) => void;
  readonly options: readonly (readonly [Value, string])[];
  readonly value: NoInfer<Value> | string;
}) {
  return (
    <fieldset className="segmented">
      <legend>{label}</legend>
      <div>
        {options.map(([option, text]) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              checked={option === value}
              onChange={() => {
                onChange(option);
              }}
            />
            <span>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider({
  label,
  maximum,
  minimum,
  onChange,
  step,
  value,
}: {
  readonly label: string;
  readonly maximum: number;
  readonly minimum: number;
  readonly onChange: (value: number) => void;
  readonly step: number;
  readonly value: number;
}) {
  return (
    <Row label={label}>
      {(id) => (
        <span className="panel-slider">
          <input
            id={id}
            type="range"
            min={minimum}
            max={maximum}
            step={step}
            value={value}
            style={{ '--progress': (value - minimum) / (maximum - minimum) } as CSSProperties}
            onChange={(event) => {
              onChange(event.target.valueAsNumber);
            }}
          />
          <output htmlFor={id}>{value}</output>
        </span>
      )}
    </Row>
  );
}

function Toggle({
  checked,
  label,
  onChange,
}: {
  readonly checked: boolean;
  readonly label: string;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="switch-row">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        checked={checked}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
    </label>
  );
}

function SeriesColor({
  color,
  name,
  onChange,
  resetLabel,
}: {
  readonly color: string | undefined;
  readonly name: string;
  readonly onChange: (color: string | null) => void;
  readonly resetLabel: string;
}) {
  const id = useId();
  return (
    <li>
      <input
        id={id}
        type="color"
        data-automatic={color === undefined || undefined}
        value={color ?? '#8e8e89'}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      <label htmlFor={id}>
        <bdi>{name}</bdi>
      </label>
      {color === undefined ? (
        <span>{resetLabel}</span>
      ) : (
        <button
          type="button"
          className="ui-focus-ring"
          aria-label={`${resetLabel}: ${name}`}
          onClick={() => {
            onChange(null);
          }}
        >
          <RotateCw aria-hidden="true" />
        </button>
      )}
    </li>
  );
}
