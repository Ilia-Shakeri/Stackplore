import assert from 'node:assert/strict';
import test from 'node:test';
import { markdownAnchors } from './markdown-anchors.mjs';

test('tracks repeated headings, punctuation and explicit anchors', () => {
  const anchors = markdownAnchors(
    '## 9.5 Accessibility\n# Setup\n## Setup\n## Setup-1\n<a id="old-setup"></a>',
  );
  assert.deepEqual(
    [...anchors],
    ['95-accessibility', 'setup', 'setup-1', 'setup-1-1', 'old-setup'],
  );
  assert.equal(anchors.has('renamed'), false);
});

test('keeps Persian text and ignores heading examples in code fences', () => {
  const anchors = markdownAnchors('## پاک‌سازی محدود تاریخچه\n~~~md\n## Hidden\n~~~\n## فارسی');
  assert.deepEqual([...anchors], ['پاکسازی-محدود-تاریخچه', 'فارسی']);
});
