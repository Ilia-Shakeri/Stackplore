import { readFile, readdir, stat } from 'node:fs/promises';
import { dirname, resolve, relative } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { markdownAnchors } from './markdown-anchors.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = [
  'README.md',
  'README.fa.md',
  'SPEC.md',
  'PLAN.md',
  'PROJECT_GUIDE.md',
  'CHANGELOG.md',
  'CONTRIBUTING.md',
  'SECURITY.md',
  'THIRD_PARTY_NOTICES.md',
  'docs/README.md',
  'docs/product-introduction.fa.md',
  'docs/roadmap.md',
  'docs/roadmap.fa.md',
  'docs/codebase-audit.md',
  'docs/implementation-plan.md',
  'docs/architecture.md',
  'docs/security.md',
  'docs/development.md',
  'docs/configuration.md',
  'docs/configuration.fa.md',
  'docs/observations.md',
  'docs/observations.fa.md',
  'docs/exploration.md',
  'docs/exploration.fa.md',
  'docs/demo.md',
  'docs/demo.fa.md',
  'docs/docker-provider.md',
  'docs/docker-provider.fa.md',
  'docs/kubernetes-provider.md',
  'docs/kubernetes-provider.fa.md',
  'docs/alerts-notifications.md',
  'docs/alerts-notifications.fa.md',
  'docs/testing.md',
  'docs/user-guide.md',
  'docs/user-guide.fa.md',
  'docs/operations/deployment.md',
  'docs/operations/deployment.fa.md',
  'docs/operations/account-recovery.md',
  'docs/operations/account-recovery.fa.md',
  'docs/operations/backup-restore.md',
  'docs/operations/backup-restore.fa.md',
  'docs/operations/troubleshooting.md',
  'docs/operations/troubleshooting.fa.md',
  'docs/operations/upgrade-rollback.md',
  'docs/operations/upgrade-rollback.fa.md',
  'docs/operations/monitoring.md',
  'docs/operations/monitoring.fa.md',
  'docs/operations/incident-response.md',
  'docs/operations/incident-response.fa.md',
  'docs/operations/release.md',
  'docs/operations/release.fa.md',
  'docs/product-review.md',
  'contracts/openapi.yaml',
];

const markdownFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true });
  const paths = [];
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) paths.push(...(await markdownFiles(path)));
    else if (entry.name.endsWith('.md')) paths.push(path);
  }
  return paths;
};

const checkDocs = async () => {
  for (const path of required) {
    const info = await stat(resolve(root, path));
    if (!info.isFile() || info.size === 0) throw new Error(`Required document missing: ${path}`);
  }
  const rootFiles = (await readdir(root)).filter((name) => name.endsWith('.md'));
  const files = [
    ...rootFiles.map((name) => resolve(root, name)),
    ...(await markdownFiles(resolve(root, 'docs'))),
  ];
  const anchors = new Map();
  let links = 0;
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    for (const match of source.matchAll(/\[[^\]\n]*\]\(<?([^\s)>]+)>?\)/g)) {
      const [target, fragment] = match[1].split('#', 2);
      if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(target)) continue;
      const path = target ? resolve(dirname(file), decodeURIComponent(target)) : file;
      const fromRoot = relative(root, path);
      if (fromRoot.startsWith('..'))
        throw new Error(`Document link leaves repo: ${relative(root, file)}`);
      try {
        await stat(path);
      } catch {
        throw new Error(`Broken link in ${relative(root, file)}: ${target}`);
      }
      if (fragment && path.endsWith('.md')) {
        if (!anchors.has(path)) {
          const markdown = path === file ? source : await readFile(path, 'utf8');
          anchors.set(path, markdownAnchors(markdown));
        }
        if (!anchors.get(path).has(decodeURIComponent(fragment))) {
          throw new Error(`Missing section in ${relative(root, file)}: ${match[1]}`);
        }
      }
      links++;
    }
  }
  process.stdout.write(`Documentation inventory and ${links} local links pass.\n`);
};

try {
  await checkDocs();
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : 'Documentation check failed'}\n`,
  );
  process.exitCode = 1;
}
