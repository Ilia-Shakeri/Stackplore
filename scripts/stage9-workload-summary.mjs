import { Buffer } from 'node:buffer';
import { constants } from 'node:fs';
import { appendFile, open } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, URL } from 'node:url';

const maximumBytes = 65_536;
const titles = new Map([
  ['load', 'load'],
  ['soak', 'read and interface soak'],
]);
const conclusions = new Set(['success', 'failure', 'cancelled', 'skipped']);
const cpuProfiles = new Set(['balanced', 'processor', 'isolated-client', 'read-priority']);

function numeric(value, unit, maximum) {
  return Number.isSafeInteger(value) && value >= 0 && value <= maximum ? `${value}${unit}` : '—';
}

function processorName(value) {
  if (typeof value !== 'string' || value.length < 1 || value.length > 128) return '—';
  return /[^\w ().@+-]/u.test(value) ? '—' : value;
}

function verdict(value) {
  return value === 'passed' || value === 'failed' ? value : 'unavailable';
}

export function workloadSummary({ mode, source, conclusion, report, partial }) {
  const title = titles.get(mode);
  if (!title || typeof source !== 'string' || !/^[a-f0-9]{40}$/u.test(source))
    throw new Error('stage9_summary.context');

  const exactReport = report?.source_revision === source ? report : undefined;
  const exactPartial = partial?.source_revision === source ? partial : undefined;
  const profile = exactReport?.cpu_profile;
  const scope =
    mode === 'load'
      ? 'Authenticated reads with the feature off, enabled idle and generating on one hosted runner'
      : 'Read and interface cycles with the application, database and processor running';
  const rows = [
    ['Source revision', `\`${source}\``],
    ['Measurement step', conclusions.has(conclusion) ? conclusion : 'unavailable'],
    ['Scope', scope],
    ['Runner CPU', processorName(exactReport?.runner?.processor)],
    ['CPU profile', cpuProfiles.has(profile) ? profile : '—'],
  ];
  if (mode === 'load') {
    const candidate = exactReport?.workload;
    const load = candidate?.source_revision === source ? candidate : undefined;
    const comparison = exactReport?.feature_comparison;
    const exactComparison = comparison?.source_revision === source ? comparison : undefined;
    const absolute = exactReport?.workload_absolute;
    const exactAbsolute = absolute?.source_revision === source ? absolute : undefined;
    const overlap = load?.actual_generation_overlap === true;
    rows.push(
      ['Absolute fixture limits', verdict(exactAbsolute?.status)],
      ['Off to active (10% limit)', verdict(exactComparison?.status)],
      ['Idle to active (10% limit)', verdict(load?.status)],
      ['Idle p95', numeric(load?.idle_p95_ms, ' ms', 10_000)],
      ['Busy p95', numeric(load?.busy_p95_ms, ' ms', 10_000)],
      ['Idle and active reads', numeric(load?.requests, ' / 160', 160)],
      ['All measured reads', numeric(exactAbsolute?.requests, ' / 240', 240)],
      ['Generation overlap', overlap ? 'verified' : 'unavailable'],
      ['Feature off p95', numeric(exactComparison?.feature_off_p95_ms, ' ms', 10_000)],
      ['Feature on p95', numeric(exactComparison?.feature_on_p95_ms, ' ms', 10_000)],
      [
        'Full overlap',
        exactComparison?.full_generation_overlap === true ? 'verified' : 'unavailable',
      ],
    );
  } else {
    const verified = exactReport?.soak?.source_revision === source ? exactReport.soak : undefined;
    const soak = verified ?? exactPartial;
    rows.push(
      ['Elapsed', numeric(soak?.duration_ms, ' ms', 6_300_000)],
      ['Completed cycles', numeric(soak?.completed_cycles, ' / 100', 100)],
      ['Successful reads', numeric(soak?.successful_reads, ' / 8,000', 8_000)],
      ['Health checks', numeric(soak?.health_checks, ' / 200', 200)],
      ['Cleared views', numeric(soak?.cleared_views, ' / 100', 100)],
      ['Resource samples', numeric(exactReport?.workload_resources?.samples, '', 180)],
    );
  }
  return [
    `## Stage 9 ${title}`,
    '',
    '| Measurement | Result |',
    '| --- | --- |',
    ...rows.map(([name, value]) => `| ${name} | ${value} |`),
    '',
  ].join('\n');
}

async function receipt(name) {
  try {
    const path = new URL(`../.tmp/${name}`, import.meta.url);
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    try {
      const status = await file.stat();
      if (!status.isFile() || status.size > maximumBytes) return undefined;
      const data = Buffer.alloc(maximumBytes + 1);
      let length = 0;
      while (length < data.length) {
        const { bytesRead } = await file.read(data, length, data.length - length, length);
        if (bytesRead === 0) break;
        length += bytesRead;
      }
      if (length > maximumBytes) return undefined;
      return JSON.parse(data.toString('utf8', 0, length));
    } finally {
      await file.close();
    }
  } catch {
    return undefined;
  }
}

async function main() {
  const env = process.env;
  if (
    env.GITHUB_ACTIONS !== 'true' ||
    env.RUNNER_ENVIRONMENT !== 'github-hosted' ||
    env.GITHUB_WORKFLOW !== 'stage9-workload' ||
    !env.GITHUB_STEP_SUMMARY
  )
    throw new Error('stage9_summary.hosted_runner');
  const mode = env.SP_STAGE9_MODE;
  const [report, partial] = await Promise.all([
    receipt('hosted-processor.json'),
    mode === 'soak' ? receipt('hosted-soak.json') : undefined,
  ]);
  const summary = workloadSummary({
    mode,
    source: env.GITHUB_SHA,
    conclusion: env.SP_STAGE9_MEASUREMENT,
    report,
    partial,
  });
  await appendFile(env.GITHUB_STEP_SUMMARY, summary, 'utf8');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch {
    process.stderr.write('stage9_summary.unavailable\n');
    process.exitCode = 1;
  }
}
