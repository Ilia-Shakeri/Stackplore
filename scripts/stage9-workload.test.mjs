import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createServerTiming,
  evaluateLoad,
  validateFeatureLoad,
  validateWorkload,
  validateSoak,
} from './stage9-workload.mjs';
import { processResources, validateResourceSamples } from './stage9-resources.mjs';
import { workloadCPUSet, assertCPUSet, workloadCPUEnvironment } from './stage9-cpu.mjs';

const source = 'a'.repeat(40);
test('load and soak give the application and processor disjoint CPU budgets', () => {
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'soak'), {
    processor: '0,1,2',
    application_database_browser: '3',
    shared: null,
  });
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t2,4,6-7\n', 'load'), {
    processor: '2,4',
    application_database_browser: '6,7',
    shared: null,
  });
  assert.doesNotThrow(() => assertCPUSet('Cpus_allowed_list:\t0-2\n', '0,1,2'));
  assert.doesNotThrow(() => assertCPUSet('Cpus_allowed_list:\t3\n', '3'));
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'load'), {
    processor: '0,1',
    application_database_browser: '2,3',
    shared: null,
  });
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'load', 'processor'), {
    processor: '0,1,2',
    application_database_browser: '3',
    shared: null,
  });
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t2,4,6-7\n', 'load', 'isolated-client'), {
    processor: '2,4',
    application_database: '6',
    browser: '7',
    shared: null,
  });
  assert.deepEqual(workloadCPUSet('Cpus_allowed_list:\t2,4,6-7\n', 'load', 'read-priority'), {
    processor: '2',
    application_database: '4,6',
    browser: '7',
    shared: null,
  });
  assert.throws(
    () => workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'soak', 'read-priority'),
    /stage9_cpu.read_priority_requires_load/u,
  );
  assert.throws(
    () => workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'soak', 'isolated-client'),
    /stage9_cpu.isolated_client_requires_load/u,
  );
  assert.throws(
    () => workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'load', 'unbounded'),
    /stage9_cpu.profile/u,
  );
  assert.throws(() => workloadCPUSet('Cpus_allowed_list:\t0-3\n', 'both'), /stage9_cpu.mode/u);
  assert.throws(() => assertCPUSet('Cpus_allowed_list:\t0-3\n', '0,1,2'), /ownership/u);
  for (const value of ['0-1', '0-4', '0,0,1,2', '3-0', '0-3;evil', ''])
    assert.throws(() => workloadCPUSet(`Cpus_allowed_list:\t${value}\n`, 'load'), /stage9_cpu/u);
});

test('balanced load separates verified sibling pairs and rejects partial topology', () => {
  const status = 'Cpus_allowed_list:\t0-3\n';
  const topology = [0, 1, 2, 3].map((cpu) => ({
    logical_cpu: cpu,
    package_id: 0,
    core_id: cpu % 2,
    visible_siblings: cpu % 2 === 0 ? [0, 2] : [1, 3],
  }));
  assert.deepEqual(workloadCPUSet(status, 'load', 'balanced', topology), {
    processor: '0,2',
    application_database_browser: '1,3',
    shared: null,
  });
  assert.deepEqual(
    workloadCPUSet(status, 'soak', 'balanced', topology),
    workloadCPUSet(status, 'soak'),
  );
  topology[3].visible_siblings = [3];
  assert.deepEqual(
    workloadCPUSet(status, 'load', 'balanced', topology),
    workloadCPUSet(status, 'load'),
  );
});

test('runner CPU receipt keeps allowed siblings and the tightest observed bandwidth', async () => {
  const files = new Map([
    ['/proc/self/cgroup', '0::/private.slice/worker.service\n'],
    ['/proc/sys/kernel/sched_schedstats', '1\n'],
    ['/sys/fs/cgroup/private.slice/cpu.max', '250000 200000\n'],
    ['/sys/fs/cgroup/private.slice/worker.service/cpu.max', '150000 100000\n'],
  ]);
  for (const [cpu, physicalPackage, core, siblings] of [
    [2, '0', '1', '2,4,36,310-311'],
    [4, '0', '1', '2,4,310-311'],
    [6, '-1', '2147483648', '6-7,9021'],
    [7, '2', '6', '7-6'],
  ]) {
    const base = `/sys/devices/system/cpu/cpu${cpu}/topology`;
    files.set(`${base}/physical_package_id`, physicalPackage);
    files.set(`${base}/core_id`, core);
    files.set(`${base}/thread_siblings_list`, siblings);
  }
  const observed = await workloadCPUEnvironment('Cpus_allowed_list:\t2,4,6-7\n', (path) =>
    files.get(path),
  );
  assert.deepEqual(observed, {
    topology_scope: 'runner_sysfs',
    topology: [
      { logical_cpu: 2, package_id: 0, core_id: 1, visible_siblings: [2, 4] },
      { logical_cpu: 4, package_id: 0, core_id: 1, visible_siblings: [2, 4] },
      { logical_cpu: 6, package_id: null, core_id: null, visible_siblings: [6, 7] },
      { logical_cpu: 7, package_id: 2, core_id: 6, visible_siblings: null },
    ],
    runner_cgroup_v2_cpu_bandwidth: {
      observed_levels: 2,
      leaf: { quota_us: 150000, period_us: 100000 },
      tightest_visible_limit: { quota_us: 250000, period_us: 200000 },
    },
    schedstats_enabled: true,
  });
});

test('runner CPU receipt distinguishes missing and unbounded controller data', async () => {
  const allowed = 'Cpus_allowed_list:\t0-3\n';
  const visited = [];
  const missing = await workloadCPUEnvironment(allowed, (path) => {
    visited.push(path);
    if (path === '/proc/self/cgroup') return '0::/private.slice/../outside';
    throw new Error('file unavailable');
  });
  assert.ok(visited.every((path) => !path.startsWith('/sys/fs/cgroup/')));
  assert.equal(missing.runner_cgroup_v2_cpu_bandwidth, null);
  assert.equal(missing.schedstats_enabled, null);
  assert.deepEqual(missing.topology[0], {
    logical_cpu: 0,
    package_id: null,
    core_id: null,
    visible_siblings: null,
  });

  const files = new Map([
    ['/proc/self/cgroup', '0::/runner.slice'],
    ['/proc/sys/kernel/sched_schedstats', '0'],
    ['/sys/fs/cgroup/runner.slice/cpu.max', 'max 100000'],
  ]);
  const unbounded = await workloadCPUEnvironment(allowed, (path) => files.get(path));
  assert.deepEqual(unbounded.runner_cgroup_v2_cpu_bandwidth, {
    observed_levels: 1,
    leaf: { quota_us: null, period_us: 100000 },
    tightest_visible_limit: null,
  });
  assert.equal(unbounded.schedstats_enabled, false);
});

test('server timing requires every probe once and keeps only aggregate timings', () => {
  const timing = createServerTiming(['off']);
  const probe = {
    msg: 'request complete',
    method: 'get',
    route: 'api_other',
    status: 200,
    duration_ms: 6,
    private_field: 'never keep this field',
  };
  assert.equal(timing.summary().status, 'incomplete');
  for (let round = 9; round >= 0; round--) {
    for (let index = 7; index >= 0; index--) {
      timing.record(
        JSON.stringify({
          ...probe,
          request_id: ['stage9', 'off', round, index].join('_'),
          duration_ms: round * 10 + index,
        }),
      );
    }
  }
  assert.deepEqual(timing.summary(), {
    status: 'collected',
    samples: {
      off: {
        requests: 80,
        latency_p50_ms: 47,
        latency_p95_ms: 93,
        round_timings: Array.from({ length: 10 }, (_, index) => ({
          round: index + 1,
          requests: 8,
          latency_p95_ms: index * 10 + 7,
        })),
        route_timings: [
          { route: '/api/v1/resources', requests: 20, latency_p95_ms: 90 },
          { route: '/api/v1/topology', requests: 20, latency_p95_ms: 91 },
          { route: '/api/v1/metrics/current', requests: 20, latency_p95_ms: 92 },
          { route: '/api/v1/events', requests: 20, latency_p95_ms: 93 },
        ],
      },
    },
  });
  timing.record(JSON.stringify({ ...probe, request_id: 'stage9_off_0_0' }));
  assert.equal(timing.summary().status, 'incomplete');
});

test('server timing separates partial phases and never accepts route or query text', () => {
  const timing = createServerTiming(['idle', 'busy']);
  const probe = {
    msg: 'request complete',
    method: 'get',
    route: 'api_other',
    status: 200,
    query: 'source=private',
  };
  timing.record(JSON.stringify({ ...probe, request_id: 'stage9_idle_4_6', duration_ms: 7 }));
  timing.record(JSON.stringify({ ...probe, request_id: 'stage9_busy_4_6', duration_ms: 19 }));
  timing.record(JSON.stringify({ ...probe, request_id: ['stage9_busy_4_7'], duration_ms: 23 }));
  timing.record(
    JSON.stringify({
      ...probe,
      request_id: 'stage9_busy_4_7',
      duration_ms: 50,
      route: '/api/v1/events?source=private',
    }),
  );
  const receipt = timing.summary();
  assert.equal(receipt.status, 'incomplete');
  assert.deepEqual(receipt.samples.idle.round_timings[4], {
    round: 5,
    requests: 1,
    latency_p95_ms: 7,
  });
  assert.deepEqual(receipt.samples.busy.route_timings[2], {
    route: '/api/v1/metrics/current',
    requests: 1,
    latency_p95_ms: 19,
  });
  assert.deepEqual(receipt.samples.busy.route_timings[3], {
    route: '/api/v1/events',
    requests: 0,
    latency_p95_ms: null,
  });
  assert.doesNotMatch(JSON.stringify(receipt), /stage9_|source=private/u);
});

const sample = (started, p95) => ({
  requests: 80,
  parallel: 8,
  rounds: 10,
  spacing_ms: 600,
  started_epoch_ms: started,
  finished_epoch_ms: started + 6000,
  latency_p95_ms: p95,
});
const fixture = () => ({
  load: {
    source_revision: source,
    status: 'collected',
    maximum_p95_ratio: 1.1,
    idle: sample(100000, 20),
    busy: sample(110000, 22),
  },
  inference: {
    source_revision: source,
    stopped: true,
    calls: [
      {
        started_epoch_ms: 111000,
        elapsed_ms: 20000,
        complete: true,
        input_match: true,
        fault: 'none',
      },
    ],
  },
});
test('actual overlap and fixed workload denominators precede the unchanged ten-percent threshold', () => {
  const { load, inference } = fixture();
  assert.equal(validateWorkload(load, inference, source).status, 'passed');
  load.busy.latency_p95_ms = 23;
  assert.equal(validateWorkload(load, inference, source).status, 'failed');
});
test('unproven overlap, source, counts, cleanup and truncated samples reject', () => {
  for (const change of [
    (value) => {
      value.load.source_revision = 'b'.repeat(40);
    },
    (value) => {
      value.load.busy.requests = 79;
    },
    (value) => {
      value.load.busy.finished_epoch_ms = 115999;
    },
    (value) => {
      value.inference.stopped = false;
    },
    (value) => {
      value.inference.calls[0].complete = false;
    },
    (value) => {
      value.inference.calls[0].started_epoch_ms = 117000;
    },
    (value) => {
      value.inference.calls.push({ ...value.inference.calls[0] });
    },
    (value) => {
      value.inference.calls.push({ ...value.inference.calls[0], started_epoch_ms: 99000 });
    },
  ]) {
    const value = fixture();
    change(value);
    assert.throws(() => validateWorkload(value.load, value.inference, source), /stage9_workload/u);
  }
});

function featureFixture() {
  const { load, inference } = fixture();
  const baseline = {
    source_revision: source,
    status: 'collected',
    feature_enabled: false,
    authenticated: true,
    history_status: 404,
    warmup_reads: 80,
    sample: sample(90000, 20),
  };
  load.warmup_reads = 80;
  load.busy.completion_ordinal = 2;
  load.busy.reads_finished_epoch_ms = 115800;
  Object.assign(inference.calls[0], {
    ordinal: 2,
    started_epoch_ms: 109000,
    dispatched_epoch_ms: 109999,
    finished_epoch_ms: 129000,
    http_status: 200,
  });
  return { baseline, load, inference };
}

test('feature-off and full generation overlap are required for the same-worker comparison', () => {
  const { baseline, load, inference } = featureFixture();
  assert.deepEqual(validateFeatureLoad(baseline, load, inference, source), {
    status: 'passed',
    source_revision: source,
    feature_off_p95_ms: 20,
    feature_on_p95_ms: 22,
    p95_ratio: 1.1,
    maximum_p95_ratio: 1.1,
    full_generation_overlap: true,
    requests: 160,
    release_accepted: false,
  });
  baseline.sample.latency_p95_ms = 19;
  assert.equal(validateFeatureLoad(baseline, load, inference, source).status, 'failed');
});

test('enabled-idle diagnosis can fail while the roadmap comparison passes', () => {
  const { baseline, load, inference } = featureFixture();
  load.idle.latency_p95_ms = 15;
  assert.equal(validateWorkload(load, inference, source).status, 'failed');
  assert.equal(validateFeatureLoad(baseline, load, inference, source).status, 'passed');
});

test('feature comparison rejects an invalid baseline or partial upstream overlap', () => {
  for (const change of [
    ({ baseline }) => {
      baseline.feature_enabled = true;
    },
    ({ baseline }) => {
      baseline.authenticated = false;
    },
    ({ baseline }) => {
      baseline.history_status = 200;
    },
    ({ baseline }) => {
      baseline.source_revision = 'b'.repeat(40);
    },
    ({ baseline }) => {
      baseline.sample.requests = 79;
    },
    ({ baseline }) => {
      baseline.warmup_reads = 79;
    },
    ({ load }) => {
      load.warmup_reads = 0;
    },
    ({ load }) => {
      load.busy.completion_ordinal = 3;
    },
    ({ inference }) => {
      inference.calls[0].dispatched_epoch_ms = 110001;
    },
    ({ inference }) => {
      inference.calls[0].finished_epoch_ms = 115799;
    },
  ]) {
    const value = featureFixture();
    change(value);
    assert.throws(
      () => validateFeatureLoad(value.baseline, value.load, value.inference, source),
      /stage9_workload/u,
    );
  }
});

function loadEvidence(version = '2.0.0-alpha.8.40') {
  const { baseline, load, inference } = featureFixture();
  const routes = [
    '/api/v1/resources',
    '/api/v1/topology',
    '/api/v1/metrics/current',
    '/api/v1/events',
  ];
  const timing = { latency_p50_ms: 10, latency_p95_ms: 15 };
  const observations = [5, 220000].map((elapsed_ms) => ({
    elapsed_ms,
    application: { rss_bytes: 1048576, peak_rss_bytes: 2097152, descriptors: 12 },
    processor: { rss_bytes: 4194304, peak_rss_bytes: 8388608, descriptors: 6 },
  }));
  function serverPhase(measured) {
    measured.reads_finished_epoch_ms = measured.started_epoch_ms + 5450;
    measured.latency_p50_ms = 15;
    measured.client_timing = { response_wait: { ...timing }, body_read: { ...timing } };
    measured.round_timings = Array.from({ length: 10 }, (_, index) => ({
      ...timing,
      round: index + 1,
      requests: 8,
      started_after_ms: 600 * index,
      last_read_after_ms: 600 * index + 50,
      latency_p95_ms: 50,
    }));
    measured.route_timings = routes.map((route) => ({ ...timing, route, requests: 20 }));
    return {
      ...timing,
      requests: 80,
      round_timings: Array.from({ length: 10 }, (_, index) => ({
        ...timing,
        round: index + 1,
        requests: 8,
      })),
      route_timings: routes.map((route) => ({ ...timing, route, requests: 20 })),
    };
  }
  return {
    source,
    version,
    baseline,
    load,
    inference,
    resources: {
      source_revision: source,
      sampling: 'before_and_after_browser',
      observations,
      final_database: { queued_runs: 0, active_runs: 0, uncertain_runs: 0 },
      ...validateResourceSamples(observations, false),
    },
    serverOff: {
      source_revision: source,
      status: 'collected',
      samples: { off: serverPhase(baseline.sample) },
    },
    serverOn: {
      source_revision: source,
      status: 'collected',
      samples: { idle: serverPhase(load.idle), busy: serverPhase(load.busy) },
    },
  };
}

test('2.x reports a failed comparison without rewriting either 10% result', () => {
  for (const version of ['2.0.0-alpha.8.40', '2.0.0-rc.1', '2.5.0']) {
    const evidence = loadEvidence(version);
    evidence.baseline.sample.latency_p95_ms = 38;
    evidence.load.idle.latency_p95_ms = 40;
    evidence.load.busy.latency_p95_ms = 49;
    const result = evaluateLoad(evidence);
    assert.equal(result.status, 'passed');
    assert.equal(result.workload.status, 'failed');
    assert.equal(result.feature_comparison.status, 'failed');
    assert.equal(result.feature_comparison.p95_ratio, 49 / 38);
    assert.deepEqual(result.workload_absolute, {
      status: 'passed',
      source_revision: source,
      version,
      requests: 240,
      feature_off_p95_ms: 38,
      idle_p95_ms: 40,
      busy_p95_ms: 49,
      release_accepted: false,
    });
  }
});

test('3.x retains the relative gate and a fixture pass never accepts release scale', () => {
  for (const version of ['3.0.0-alpha.1', '3.0.0-rc.1', '3.0.0']) {
    const evidence = loadEvidence(version);
    assert.equal(evaluateLoad(evidence).status, 'passed');
    evidence.load.busy.latency_p95_ms++;
    const result = evaluateLoad(evidence);
    assert.equal(result.status, 'failed');
    assert.equal(result.feature_comparison.status, 'failed');
    assert.equal(result.workload_absolute.status, 'passed');
    assert.equal(result.workload_absolute.release_accepted, false);
  }
  for (const version of [
    undefined,
    null,
    2,
    '1.0.3',
    '4.0.0',
    '2',
    '2.0',
    '2.0.0-beta',
    '2.0.0-alpha.bad',
    '2.0.0-alpha.01',
    '2.0.0-rc.0',
    '2.0.0-rc.1.2',
    '2.0.0-rc.01',
    '2.0.0\n',
  ])
    assert.throws(() => evaluateLoad({ ...loadEvidence(), version }), /stage9_workload.version/u);
});

test('both resource measurements and a drained queue must back a passing load receipt', () => {
  for (const change of [
    (value) => {
      value.source_revision = 'b'.repeat(40);
    },
    (value) => {
      value.observations.pop();
    },
    (value) => {
      value.observations[1] = null;
    },
    (value) => {
      value.samples = 1;
    },
    (value) => {
      value.observations[1].processor.descriptors = 257;
    },
    (value) => {
      value.last_elapsed_ms--;
    },
    (value) => {
      value.final_database.uncertain_runs = 1;
    },
  ]) {
    const evidence = loadEvidence();
    change(evidence.resources);
    const result = evaluateLoad(evidence);
    assert.equal(result.workload_absolute.status, 'failed');
    assert.equal(result.status, 'failed');
    assert.equal(result.feature_comparison.status, 'passed');
  }
});

test('all three phases need complete client and matching server timings within absolute limits', () => {
  for (const phase of ['off', 'idle', 'busy']) {
    for (const change of [
      (client) => {
        client.latency_p95_ms = 0;
      },
      (client) => {
        client.latency_p95_ms = 10_001;
      },
      (client) => {
        client.finished_epoch_ms = client.started_epoch_ms + 5999;
      },
      (client) => {
        client.finished_epoch_ms = client.started_epoch_ms + 120_001;
      },
      (client) => {
        client.reads_finished_epoch_ms--;
      },
      (client) => {
        client.client_timing = null;
      },
      (client) => {
        client.round_timings.pop();
      },
      (client) => {
        client.route_timings[1].requests = 19;
      },
      (client) => {
        client.round_timings[2].started_after_ms = 0;
      },
      (_, server) => {
        server.requests = 79;
      },
      (_, server) => {
        server.route_timings.pop();
      },
      (_, server) => {
        server.round_timings[0].latency_p95_ms = 10_001;
      },
      (_, server) => {
        server.round_timings[3].round = 3;
      },
      (_, server) => {
        server.route_timings[0].route = '/private';
      },
    ]) {
      const evidence = loadEvidence();
      const client = phase === 'off' ? evidence.baseline.sample : evidence.load[phase];
      const server = phase === 'off' ? evidence.serverOff : evidence.serverOn;
      change(client, server.samples[phase]);
      const result = evaluateLoad(evidence);
      assert.equal(result.status, 'failed');
      assert.equal(result.workload_absolute.status, 'failed');
    }
  }
});

test('a passing ratio cannot compensate for missing, mismatched or incomplete evidence', () => {
  for (const change of [
    (value) => {
      value.baseline = undefined;
    },
    (value) => {
      value.load.warmup_reads = 79;
    },
    (value) => {
      value.inference.calls[0].finished_epoch_ms = 115449;
    },
    (value) => {
      value.serverOff.source_revision = 'b'.repeat(40);
    },
    (value) => {
      value.serverOn.status = 'incomplete';
    },
    (value) => {
      value.serverOff = undefined;
    },
  ]) {
    const evidence = loadEvidence();
    change(evidence);
    const result = evaluateLoad(evidence);
    assert.equal(result.status, 'failed');
    assert.equal(result.workload_absolute.status, 'failed');
  }
});

const soakFixture = () => ({
  source_revision: source,
  status: 'passed',
  expected_cycles: 100,
  completed_cycles: 100,
  successful_reads: 8000,
  health_checks: 200,
  cleared_views: 100,
  duration_ms: 3600000,
  samples: Array.from({ length: 100 }, (_, i) => ({
    cycle: i + 1,
    elapsed_ms: (i + 1) * 36000,
    read_p95_ms: 20,
  })),
});
test('a real hour and all one hundred distinct cycle receipts are mandatory', () => {
  assert.equal(validateSoak(soakFixture(), source).status, 'passed');
  for (const change of [
    (value) => {
      value.duration_ms = 3599999;
    },
    (value) => {
      value.successful_reads = 7999;
    },
    (value) => {
      value.samples.pop();
    },
    (value) => {
      value.samples[1].cycle = 1;
    },
    (value) => {
      value.samples[1].elapsed_ms = 0;
    },
    (value) => {
      value.health_checks = 199;
    },
  ]) {
    const value = soakFixture();
    change(value);
    assert.throws(() => validateSoak(value, source), /stage9_workload/u);
  }
});

test('owned process samples reject invalid measurements, memory and descriptor growth', () => {
  assert.deepEqual(processResources('VmRSS: 1024 kB\nVmHWM: 2048 kB\n', 5), {
    rss_bytes: 1048576,
    peak_rss_bytes: 2097152,
    descriptors: 5,
  });
  assert.throws(() => processResources('VmRSS: 0 kB\nVmHWM: 0 kB\n', 5));
  const samples = Array.from({ length: 121 }, (_, index) => ({
    elapsed_ms: index * 30000,
    application: { rss_bytes: 30 * 1024 * 1024, peak_rss_bytes: 40 * 1024 * 1024, descriptors: 12 },
    processor: {
      rss_bytes: 3 * 1024 * 1024 * 1024,
      peak_rss_bytes: 3 * 1024 * 1024 * 1024,
      descriptors: 12,
    },
  }));
  assert.equal(validateResourceSamples(samples, true).status, 'passed');
  assert.throws(() => validateResourceSamples(samples.slice(1), true), /duration/u);
  samples.at(-1).application.descriptors = 100;
  assert.throws(() => validateResourceSamples(samples, true), /growth/u);
  samples.at(-1).application.descriptors = 12;
  samples.at(-1).application.peak_rss_bytes = 513 * 1024 * 1024;
  assert.throws(() => validateResourceSamples(samples, true), /budget/u);
});
