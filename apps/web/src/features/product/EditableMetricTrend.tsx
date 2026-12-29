import { IconButton } from '@stackplore/ui';
import { Pencil } from '@stackplore/ui/icons';
import { lazy, Suspense, useState } from 'react';

import { MetricTrend, type MetricTrendProps } from './MetricTrend';
import { usePanelOptions } from './panel-store';

const PanelEditor = lazy(() =>
  import('./PanelEditor').then((module) => ({ default: module.PanelEditor })),
);

/** A metric chart with its saved appearance and a button that opens the panel editor. */
export function EditableMetricTrend(props: Omit<MetricTrendProps, 'action' | 'options'>) {
  const { options, save } = usePanelOptions(props.metric);
  const [editing, setEditing] = useState(false);
  const { t } = props;
  return (
    <>
      <MetricTrend
        {...props}
        options={options}
        action={
          <IconButton
            className="trend-edit"
            variant="ghost"
            aria-label={t('panel.edit', { name: props.title })}
            title={t('panel.edit', { name: props.title })}
            onClick={() => {
              setEditing(true);
            }}
          >
            <Pencil aria-hidden="true" />
          </IconButton>
        }
      />
      {editing ? (
        <Suspense fallback={null}>
          <PanelEditor
            {...props}
            saved={options}
            onSave={save}
            onClose={() => {
              setEditing(false);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
