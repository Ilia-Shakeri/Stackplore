export const POSTGRES_IMAGE_POLICY_PATH = 'deploy/postgres-image.json';
export const MINIMUM_POSTGRES_VERSION = '17.11';
export const API_WEB_BUILD_IMAGE =
  'node:24.18.0-alpine@sha256:a0b9bf06e4e6193cf7a0f58816cc935ff8c2a908f81e6f1a95432d679c54fbfd';
export const API_RUNTIME_IMAGE =
  'alpine:3.23@sha256:85fe1e81d6758c208f3e1eed4338a1997e19d4be002d4dd32d3100c9a8c010a0';
export const API_RUNTIME_COMMAND = [
  'RUN apk add --no-cache --upgrade',
  'musl=1.2.5-r25 musl-utils=1.2.5-r25 zlib=1.4-r0 ca-certificates tzdata busybox=1.37.0-r34 busybox-binsh=1.37.0-r34 ssl_client=1.37.0-r34 &&',
  'addgroup -S -g 10001 stackplore &&',
  'adduser -S -D -H -u 10001 -G stackplore stackplore &&',
  'install -d -o stackplore -g stackplore -m 0700 /var/lib/stackplore',
].join(' ');
export const POSTGRES_RUNTIME_PATCH_COMMAND =
  'RUN apk add --no-cache --upgrade musl=1.2.6-r5 musl-utils=1.2.6-r5 zlib=1.4-r0 krb5-libs=1.22.5-r0 libxslt=1.1.43-r4 busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35';
export const GOSU_BUILD_IMAGE =
  'golang:1.26.12-alpine@sha256:4d2cf55d41880773be5cf6ad35fbdd53d3555d44e476a7892594482eac973bbe';

const policyKeys = [
  'schema_version',
  'image',
  'version',
  'server_version_num',
  'platform',
  'minimum_native_tools',
  'runtime_image',
  'gosu_version',
  'gosu_source_commit',
  'gosu_source_sha256',
  'gosu_build_go',
];

const fail = (message) => {
  throw new Error(`PostgreSQL image policy failed: ${message}`);
};

export function validatePostgresImagePolicy(policy) {
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) {
    fail('policy must be an object');
  }
  if (
    Object.keys(policy).length !== policyKeys.length ||
    policyKeys.some((key) => !Object.hasOwn(policy, key))
  ) {
    fail('policy fields must match schema 1');
  }
  if (policy.schema_version !== 1) fail('schema_version must be 1');
  const versionMatch =
    typeof policy.version === 'string' ? /^17\.(0|[1-9]\d{0,3})$/u.exec(policy.version) : null;
  if (!versionMatch || versionMatch[0] !== policy.version || Number(versionMatch[1]) < 11) {
    fail(`version must be PostgreSQL 17 at or above ${MINIMUM_POSTGRES_VERSION}`);
  }
  if (policy.server_version_num !== 170_000 + Number(versionMatch[1])) {
    fail('server_version_num must match version');
  }
  if (typeof policy.image !== 'string') fail('image must be a string');
  const imagePrefix = `postgres:${policy.version}-alpine@sha256:`;
  const digest = policy.image.slice(imagePrefix.length);
  if (
    !policy.image.startsWith(imagePrefix) ||
    digest.length !== 64 ||
    !/^[a-f0-9]{64}$/u.test(digest)
  ) {
    fail('image must match version and include a SHA-256 digest');
  }
  if (policy.platform !== 'linux/amd64') fail('platform must be linux/amd64');
  if (policy.minimum_native_tools !== MINIMUM_POSTGRES_VERSION) {
    fail(`minimum_native_tools must be ${MINIMUM_POSTGRES_VERSION}`);
  }
  const runtimeMatch =
    typeof policy.runtime_image === 'string'
      ? /^stackplore-postgres:(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:alpha|beta|rc)\.(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?)?$/u.exec(
          policy.runtime_image,
        )
      : null;
  if (!runtimeMatch || runtimeMatch[0] !== policy.runtime_image)
    fail('runtime_image must be a versioned Stackplore PostgreSQL image');
  if (policy.gosu_version !== '1.19' || policy.gosu_build_go !== '1.26.12')
    fail('gosu must be version 1.19 rebuilt with Go 1.26.12');
  if (
    typeof policy.gosu_source_commit !== 'string' ||
    !/^[a-f0-9]{40}$/u.test(policy.gosu_source_commit) ||
    typeof policy.gosu_source_sha256 !== 'string' ||
    !/^[a-f0-9]{64}$/u.test(policy.gosu_source_sha256)
  )
    fail('gosu source must include an exact commit and SHA-256 archive digest');
  return policy;
}
