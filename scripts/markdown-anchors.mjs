export function markdownAnchors(source) {
  const anchors = new Set();
  const nextSuffix = new Map();
  let fence;
  for (const line of source.split(/\r?\n/u)) {
    const marker = /^ {0,3}(\x60{3,}|~{3,})(.*)$/u.exec(line);
    if (fence) {
      if (marker?.[1].startsWith(fence) && !marker[2].trim()) fence = undefined;
      continue;
    }
    if (marker) {
      fence = marker[1];
      continue;
    }
    for (const match of line.matchAll(/<a\s+[^>]*?\b(?:id|name)=["']([^"']+)["']/giu)) {
      anchors.add(match[1]);
    }
    const heading = /^ {0,3}#{1,6}\s+(.+)$/u.exec(line);
    if (!heading) continue;
    const base = heading[1]
      .replace(/\s+#+\s*$/u, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/gu, '$1')
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, '')
      .replaceAll(' ', '-');
    let suffix = nextSuffix.get(base) ?? 0;
    let id = base;
    while (anchors.has(id)) {
      suffix++;
      id = `${base}-${suffix}`;
    }
    nextSuffix.set(base, suffix);
    anchors.add(id);
  }
  return anchors;
}
