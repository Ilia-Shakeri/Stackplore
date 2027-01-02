import assert from 'node:assert/strict';
import test from 'node:test';
import { workloadSummary } from './stage9-workload-summary.mjs';

const source = 'a'.repeat(40);
const privateText = 'private workload trace';

test('job summary retains only fixed metadata from the matching load receipt', () => {
  const summary = workloadSummary({
    mode: 'load',
    source,
    conclusion: 'failure',
    report: {
      source_revision: source,
      error_code: privateText,
      runner: { processor: 'Intel(R) Xeon(R) 6975P-C' },
      cpu_profile: 'read-priority',
      workload: {
        source_revision: source,
        idle_p95_ms: 24,
        busy_p95_ms: 32,
        actual_generation_overlap: true,
        requests: 160,
        scope: privateText,
      },
    },
  });
  assert.match(summary, /\| Measurement step \| failure \|/u);
  assert.match(summary, /\| Runner CPU \| Intel\(R\) Xeon\(R\) 6975P-C \|/u);
  assert.match(summary, /\| CPU profile \| read-priority \|/u);
  assert.match(summary, /\| Scope \| Authenticated reads with the feature off/u);
  assert.match(summary, /\| Busy p95 \| 32 ms \|/u);
  assert.match(summary, /\| Generation overlap \| verified \|/u);
  assert.ok(!summary.includes(privateText));
});

test('load summary shows both relative failures alongside the absolute verdict', () => {
  const summary = workloadSummary({
    mode: 'load',
    source,
    conclusion: 'success',
    report: {
      source_revision: source,
      workload_absolute: { source_revision: source, status: 'passed', requests: 240 },
      workload: {
        source_revision: source,
        status: 'failed',
        idle_p95_ms: 40,
        busy_p95_ms: 49,
        actual_generation_overlap: true,
        requests: 160,
      },
      feature_comparison: {
        source_revision: source,
        status: 'failed',
        feature_off_p95_ms: 38,
        feature_on_p95_ms: 49,
        full_generation_overlap: true,
      },
    },
  });
  for (const row of [
    'Absolute fixture limits | passed',
    'Off to active (10% limit) | failed',
    'Idle to active (10% limit) | failed',
    'Feature off p95 | 38 ms',
    'Idle p95 | 40 ms',
    'Feature on p95 | 49 ms',
    'All measured reads | 240 / 240',
  ])
    assert.ok(summary.includes(`| ${row} |`), row);
});

test('soak summary labels step failure and displays bounded partial counts', () => {
  const summary = workloadSummary({
    mode: 'soak',
    source,
    conclusion: 'failure',
    report: {
      source_revision: 'b'.repeat(40),
      runner: { processor: 'AMD EPYC 7763 64-Core Processor' },
      workload_resources: { samples: 121 },
    },
    partial: {
      source_revision: source,
      duration_ms: 1_200_000,
      completed_cycles: 20,
      successful_reads: 1_600,
      health_checks: 41,
      cleared_views: privateText,
    },
  });
  assert.match(summary, /\| Elapsed \| 1200000 ms \|/u);
  assert.match(summary, /\| Completed cycles \| 20 \/ 100 \|/u);
  assert.match(summary, /\| Scope \| Read and interface cycles/u);
  assert.match(summary, /\| Runner CPU \| — \|/u);
  assert.match(summary, /\| Resource samples \| — \|/u);
  assert.ok(!summary.includes(privateText));
});

test('summary rejects arbitrary context and ignores mismatched load revision', () => {
  const summary = workloadSummary({
    mode: 'load',
    source,
    conclusion: privateText,
    report: {
      source_revision: source,
      runner: { processor: `Intel | ${privateText}\n` },
      cpu_profile: privateText,
      workload: { source_revision: 'b'.repeat(40), idle_p95_ms: 43 },
      workload_absolute: { source_revision: 'b'.repeat(40), status: 'passed' },
      feature_comparison: { source_revision: source, status: privateText },
    },
  });
  assert.match(summary, /\| Measurement step \| unavailable \|/u);
  assert.match(summary, /\| Runner CPU \| — \|/u);
  assert.match(summary, /\| CPU profile \| — \|/u);
  assert.match(summary, /\| Idle p95 \| — \|/u);
  assert.ok(summary.includes('| Absolute fixture limits | unavailable |'));
  assert.ok(summary.includes('| Off to active (10% limit) | unavailable |'));
  assert.ok(!summary.includes(privateText));
  assert.throws(() => workloadSummary({ mode: 'load', source: privateText }), /context/u);
  assert.throws(() => workloadSummary({ mode: privateText, source }), /context/u);
});
