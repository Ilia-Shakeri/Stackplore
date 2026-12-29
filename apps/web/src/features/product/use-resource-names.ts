import { useEffect, useState } from 'react';

import { useProductApi } from './product-context';

const unnamed: ReadonlyMap<string, string> = new Map();

/** Names are a reading aid. A failed or partial read leaves the exact identifiers in place. */
export function useResourceNames(sourceId: string | undefined, enabled = true) {
  const api = useProductApi();
  const [names, setNames] = useState(unnamed);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setNames(unnamed);
    void api
      .listResources({
        signal: controller.signal,
        limit: 100,
        ...(sourceId === undefined ? {} : { sourceId }),
      })
      .then(
        (page) => {
          if (!controller.signal.aborted)
            setNames(new Map(page.items.map((resource) => [resource.id, resource.name])));
        },
        () => undefined,
      );
    return () => {
      controller.abort();
    };
  }, [api, enabled, sourceId]);
  return names;
}
