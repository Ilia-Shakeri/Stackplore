import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';
import path from 'node:path';
import {
  API_RUNTIME_COMMAND,
  API_RUNTIME_IMAGE,
  API_WEB_BUILD_IMAGE,
  POSTGRES_IMAGE_POLICY_PATH,
  GOSU_BUILD_IMAGE,
  POSTGRES_RUNTIME_PATCH_COMMAND,
  validatePostgresImagePolicy,
} from './runtime-image-policy.mjs';

export const RUNTIME_IMAGE_REFERENCE_COUNTS = Object.freeze({
  'compose.yaml': 1,
  '.github/workflows/ci.yml': 2,
  '.github/workflows/release.yml': 1,
});
export const POSTGRES_DOCKERFILE_PATH = 'deploy/Dockerfile.postgres';
export const API_DOCKERFILE_PATH = 'deploy/Dockerfile.api';

const scalarValue = (raw) => {
  const value = raw.trim();
  if (value.startsWith("'")) return value.match(/^'((?:[^']|'')*)'(?:\s+#.*)?$/u)?.[1];
  if (value.startsWith('"')) return value.match(/^"([^"\\]*)"(?:\s+#.*)?$/u)?.[1];
  return value.replace(/\s+#.*$/u, '').trim();
};

// Only support the two checked-in build recipes. A patch in a builder cannot
// establish the packages installed in the final image.
function checkStages(sources, file, name, stages, command) {
  const recipe = sources[file];
  if (typeof recipe !== 'string') throw new Error(`Runtime image source missing: ${file}`);
  const lines = recipe.replace(/[ \t]+\\\r?\n[ \t]*/gu, ' ').split(/\r?\n/u);
  const from = lines.filter((line) => /^\s*FROM\s/iu.test(line));
  const runtime = lines.slice(lines.lastIndexOf(stages.at(-1)) + 1);
  const runs = runtime.filter((line) => /^\s*RUN\s/iu.test(line));
  if (
    /^\s*#\s*escape\s*=/imu.test(recipe) ||
    from.length !== stages.length ||
    from.some((line, index) => line !== stages[index]) ||
    runs.length !== 1 ||
    runs[0] !== command
  )
    throw new Error(`Runtime ${name} Dockerfile build-input drift`);
  return recipe;
}

export function validateRuntimeImageReferences(policy, sources) {
  validatePostgresImagePolicy(policy);
  for (const [file, expectedCount] of Object.entries(RUNTIME_IMAGE_REFERENCE_COUNTS)) {
    const source = sources[file];
    if (typeof source !== 'string') throw new Error(`Runtime image source missing: ${file}`);
    const references = [
      ...source.matchAll(
        /^\s*(?:image|'image'|"image"|STACKPLORE_TEST_POSTGRES_IMAGE)\s*:\s*(.+)$/gmu,
      ),
    ]
      .map((match) => scalarValue(match[1]))
      .filter(
        (value) =>
          typeof value === 'string' &&
          /(?:^|\/)(?:stackplore-postgres|postgres)(?=[:@\s]|$)/u.test(value),
      );
    if (references.length !== expectedCount) {
      throw new Error(
        `Runtime PostgreSQL image reference count drift: ${file} (expected ${expectedCount}, found ${references.length})`,
      );
    }
    if (references.some((reference) => reference !== policy.runtime_image)) {
      throw new Error(`Runtime PostgreSQL image drift: ${file}`);
    }
  }
  checkStages(
    sources,
    API_DOCKERFILE_PATH,
    'API',
    [
      `FROM ${API_WEB_BUILD_IMAGE} AS web-build`,
      `FROM ${GOSU_BUILD_IMAGE} AS build`,
      `FROM ${API_RUNTIME_IMAGE}`,
    ],
    API_RUNTIME_COMMAND,
  );
  const dockerfile = checkStages(
    sources,
    POSTGRES_DOCKERFILE_PATH,
    'PostgreSQL',
    [`FROM ${GOSU_BUILD_IMAGE} AS gosu-build`, `FROM ${policy.image}`],
    POSTGRES_RUNTIME_PATCH_COMMAND,
  );
  const sourceLine = `ADD --checksum=sha256:${policy.gosu_source_sha256} https://codeload.github.com/tianon/gosu/tar.gz/${policy.gosu_source_commit} /tmp/gosu.tar.gz`;
  const lines = dockerfile.split(/\r?\n/u);
  const runtimeLines = lines.slice(lines.lastIndexOf(`FROM ${policy.image}`) + 1);
  if (
    !runtimeLines.includes(POSTGRES_RUNTIME_PATCH_COMMAND) ||
    !lines.includes(sourceLine) ||
    !dockerfile.includes(`test "$(go env GOVERSION)" = 'go${policy.gosu_build_go}'`) ||
    !dockerfile.includes(`grep -qx 'const Version = "${policy.gosu_version}"' version.go`) ||
    !dockerfile.includes('CGO_ENABLED=0 go build -trimpath -buildvcs=false -o /out/gosu .') ||
    !lines.includes('COPY --from=gosu-build --chmod=0755 /out/gosu /usr/local/bin/gosu') ||
    !lines.includes(
      'COPY --from=gosu-build /out/licenses/ /usr/share/licenses/stackplore-postgres/',
    ) ||
    /^\s*(?:ENTRYPOINT|CMD|USER)\s/gimu.test(dockerfile) ||
    /^#\s*syntax\s*=/gimu.test(dockerfile)
  )
    throw new Error('Runtime PostgreSQL Dockerfile build-input drift');
  return policy;
}

export async function checkRuntimeImages(root = new URL('..', import.meta.url)) {
  const read = (file) => readFile(new URL(file, root), 'utf8');
  const policy = validatePostgresImagePolicy(JSON.parse(await read(POSTGRES_IMAGE_POLICY_PATH)));
  const entries = await Promise.all(
    [
      ...Object.keys(RUNTIME_IMAGE_REFERENCE_COUNTS),
      API_DOCKERFILE_PATH,
      POSTGRES_DOCKERFILE_PATH,
    ].map(async (file) => [file, await read(file)]),
  );
  return validateRuntimeImageReferences(policy, Object.fromEntries(entries));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const policy = await checkRuntimeImages();
    process.stdout.write(`API and PostgreSQL ${policy.version} images match the pinned policy.\n`);
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : 'Runtime image check failed'}\n`,
    );
    process.exitCode = 1;
  }
}
