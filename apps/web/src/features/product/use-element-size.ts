import { useEffect, useRef, useState } from 'react';

/** Drawing in real pixels keeps round caps round; the fallback covers the first paint. */
export function useElementSize<Target extends Element>(width: number, height: number) {
  const ref = useRef<Target>(null);
  const [size, setSize] = useState({ width, height });
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry === undefined) return;
      const next = {
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      };
      if (next.width < 40 || next.height < 40) return;
      setSize((current) =>
        current.width === next.width && current.height === next.height ? current : next,
      );
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);
  return [ref, size] as const;
}
