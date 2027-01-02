import { validateResourceSamples } from './stage9-resources.mjs';

// The probe index follows the route order in hosted-workload.ts. Logs include no query.
const timedReadRoutes = [
  '/api/v1/resources',
  '/api/v1/topology',
  '/api/v1/metrics/current',
  '/api/v1/events',
];

function percentile(sorted, fraction) {
  return sorted[Math.ceil(sorted.length * fraction) - 1] ?? null;
}

function bucketTiming(durations) {
  return {
    requests: durations.length,
    latency_p95_ms: percentile(
      durations.sort((left, right) => left - right),
      0.95,
    ),
  };
}

function summarizeServerReads(values) {
  const rounds = Array.from({ length: 10 }, () => []);
  const routes = timedReadRoutes.map(() => []);
  for (const [slot, duration] of values) {
    rounds[Math.floor(slot / 8)].push(duration);
    routes[(slot % 8) % timedReadRoutes.length].push(duration);
  }
  const sorted = [...values.values()].sort((left, right) => left - right);
  return {
    requests: sorted.length,
    latency_p50_ms: percentile(sorted, 0.5),
    latency_p95_ms: percentile(sorted, 0.95),
    round_timings: rounds.map((durations, index) => ({
      round: index + 1,
      ...bucketTiming(durations),
    })),
    route_timings: routes.map((durations, index) => ({
      route: timedReadRoutes[index],
      ...bucketTiming(durations),
    })),
  };
}

export function createServerTiming(phases) {
  const records = new Map(phases.map((phase) => [phase, new Map()]));
  let invalid = false;
  return {
    record(line) {
      if (line.length > 2048 || !line.includes('"stage9_')) return;
      let entry;
      try {
        entry = JSON.parse(line);
      } catch {
        return;
      }
      if (typeof entry?.request_id !== 'string') return;
      const match = /^stage9_(off|idle|busy)_([0-9])_([0-7])$/u.exec(entry.request_id);
      if (!match) return;
      const samples = records.get(match[1]);
      const slot = 8 * Number(match[2]) + Number(match[3]);
      if (
        !samples ||
        samples.has(slot) ||
        entry.msg !== 'request complete' ||
        entry.method !== 'get' ||
        entry.route !== 'api_other' ||
        entry.status !== 200 ||
        !Number.isInteger(entry.duration_ms) ||
        entry.duration_ms < 0 ||
        entry.duration_ms > 10_000
      ) {
        invalid = true;
        return;
      }
      samples.set(slot, entry.duration_ms);
    },
    summary() {
      const samples = Object.fromEntries(
        [...records].map(([phase, values]) => [phase, summarizeServerReads(values)]),
      );
      const complete = !invalid && Object.values(samples).every((value) => value.requests === 80);
      return { status: complete ? 'collected' : 'incomplete', samples };
    },
  };
}

function assertReadSample(sample) {
  if (
    sample?.requests !== 80 ||
    sample.parallel !== 8 ||
    sample.rounds !== 10 ||
    sample.spacing_ms !== 600 ||
    !Number.isSafeInteger(sample.started_epoch_ms) ||
    !Number.isSafeInteger(sample.finished_epoch_ms) ||
    sample.finished_epoch_ms - sample.started_epoch_ms < 6000 ||
    sample.finished_epoch_ms - sample.started_epoch_ms > 120000 ||
    !Number.isInteger(sample.latency_p95_ms) ||
    sample.latency_p95_ms < 1 ||
    sample.latency_p95_ms > 10000
  )
    throw new Error('stage9_workload.sample');
}

export function validateWorkload(load, inference, source) {
  if (
    load?.source_revision !== source ||
    load.status !== 'collected' ||
    load.maximum_p95_ratio !== 1.1 ||
    inference?.source_revision !== source ||
    inference.stopped !== true
  )
    throw new Error('stage9_workload.receipt');
  assertReadSample(load.idle);
  assertReadSample(load.busy);
  if (load.idle.finished_epoch_ms > load.busy.started_epoch_ms || !Array.isArray(inference.calls))
    throw new Error('stage9_workload.order');
  const overlapping = inference.calls.filter(
    (call) =>
      call.complete === true &&
      call.fault === 'none' &&
      call.input_match === true &&
      Number.isSafeInteger(call.started_epoch_ms) &&
      call.started_epoch_ms < load.busy.finished_epoch_ms &&
      call.started_epoch_ms + call.elapsed_ms > load.busy.started_epoch_ms,
  );
  if (overlapping.length !== 1) throw new Error('stage9_workload.generation_overlap');
  const idleOverlap = inference.calls.some(
    (call) =>
      call.started_epoch_ms < load.idle.finished_epoch_ms &&
      call.started_epoch_ms + call.elapsed_ms > load.idle.started_epoch_ms,
  );
  if (idleOverlap) throw new Error('stage9_workload.idle_overlap');
  const ratio = load.busy.latency_p95_ms / load.idle.latency_p95_ms;
  return {
    status: ratio <= 1.1 ? 'passed' : 'failed',
    source_revision: source,
    scope: load.scope,
    requests: 160,
    actual_generation_overlap: true,
    p95_ratio: ratio,
    maximum_p95_ratio: 1.1,
    idle_p95_ms: load.idle.latency_p95_ms,
    busy_p95_ms: load.busy.latency_p95_ms,
    release_accepted: false,
  };
}

export function validateFeatureLoad(baseline, load, inference, source) {
  const diagnostic = validateWorkload(load, inference, source);
  if (
    baseline?.source_revision !== source ||
    baseline.status !== 'collected' ||
    baseline.feature_enabled !== false ||
    baseline.authenticated !== true ||
    baseline.history_status !== 404 ||
    baseline.warmup_reads !== 80 ||
    load.warmup_reads !== 80
  )
    throw new Error('stage9_workload.disabled_baseline');
  const off = baseline.sample;
  const on = load.busy;
  assertReadSample(off);
  if (off.finished_epoch_ms > load.idle.started_epoch_ms)
    throw new Error('stage9_workload.feature_order');

  if (
    !Number.isSafeInteger(on.completion_ordinal) ||
    on.completion_ordinal < 1 ||
    on.completion_ordinal > 8 ||
    !Number.isSafeInteger(on.reads_finished_epoch_ms) ||
    on.reads_finished_epoch_ms <= on.started_epoch_ms ||
    on.reads_finished_epoch_ms > on.finished_epoch_ms
  )
    throw new Error('stage9_workload.full_overlap');

  const calls = inference.calls.filter((call) => call.ordinal === on.completion_ordinal);
  const [call] = calls;
  if (
    calls.length !== 1 ||
    call?.complete !== true ||
    call.fault !== 'none' ||
    call.input_match !== true ||
    call.http_status !== 200 ||
    !Number.isSafeInteger(call.started_epoch_ms) ||
    !Number.isSafeInteger(call.dispatched_epoch_ms) ||
    !Number.isSafeInteger(call.finished_epoch_ms) ||
    call.dispatched_epoch_ms < call.started_epoch_ms ||
    call.dispatched_epoch_ms > on.started_epoch_ms ||
    call.finished_epoch_ms < on.reads_finished_epoch_ms
  )
    throw new Error('stage9_workload.full_overlap');

  const ratio = on.latency_p95_ms / off.latency_p95_ms;
  return {
    status: ratio <= diagnostic.maximum_p95_ratio ? 'passed' : 'failed',
    source_revision: source,
    feature_off_p95_ms: off.latency_p95_ms,
    feature_on_p95_ms: on.latency_p95_ms,
    p95_ratio: ratio,
    maximum_p95_ratio: diagnostic.maximum_p95_ratio,
    full_generation_overlap: true,
    requests: 160,
    release_accepted: false,
  };
}

function validTiming(value, maximum, median = true) {
  return (
    Number.isInteger(value?.latency_p95_ms) &&
    value.latency_p95_ms >= 0 &&
    value.latency_p95_ms <= maximum &&
    (!median ||
      (Number.isInteger(value.latency_p50_ms) &&
        value.latency_p50_ms >= 0 &&
        value.latency_p50_ms <= value.latency_p95_ms))
  );
}

// Server probes cover individual successful HTTP responses. The client also
// measures body decoding and disposal, which count toward the batch deadline.
function completeTimings(sample, server) {
  const maximum = server ? 10_000 : sample?.finished_epoch_ms - sample?.started_epoch_ms;
  if (
    sample?.requests !== 80 ||
    !validTiming(sample, maximum) ||
    !Array.isArray(sample.round_timings) ||
    sample.round_timings.length !== 10 ||
    !Array.isArray(sample.route_timings) ||
    sample.route_timings.length !== timedReadRoutes.length
  )
    return false;
  let last = 0;
  for (const [index, round] of sample.round_timings.entries()) {
    if (round?.round !== index + 1 || round.requests !== 8 || !validTiming(round, maximum, !server))
      return false;
    if (server) continue;
    if (
      !Number.isSafeInteger(round.started_after_ms) ||
      !Number.isSafeInteger(round.last_read_after_ms) ||
      round.started_after_ms < last ||
      round.last_read_after_ms < round.started_after_ms + round.latency_p95_ms ||
      round.last_read_after_ms > maximum
    )
      return false;
    last = round.last_read_after_ms;
  }
  for (const [index, route] of sample.route_timings.entries()) {
    if (
      route?.route !== timedReadRoutes[index] ||
      route.requests !== 20 ||
      !validTiming(route, maximum, !server)
    )
      return false;
  }
  return (
    server ||
    (sample.started_epoch_ms > 0 &&
      sample.reads_finished_epoch_ms === sample.started_epoch_ms + last &&
      validTiming(sample.client_timing?.response_wait, maximum) &&
      validTiming(sample.client_timing?.body_read, maximum))
  );
}

// ADR-0027 changes only the 2.x fixture decision. This runner cannot certify
// the separate 3.x reference-scale target.
export function workloadPolicy(version) {
  if (
    typeof version !== 'string' ||
    !/^[23]\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-alpha(?:\.(?:0|[1-9]\d*))+|-rc\.[1-9]\d*)?$/u.test(
      version,
    )
  )
    throw new Error('stage9_workload.version');
  return version.startsWith('2.') ? 'absolute' : 'absolute_and_relative';
}

export function evaluateLoad({
  version,
  source,
  baseline,
  load,
  inference,
  serverOff,
  serverOn,
  resources,
}) {
  const policy = workloadPolicy(version);
  const result = {
    status: 'failed',
    workload_absolute: {
      source_revision: source,
      version,
      status: 'failed',
      release_accepted: false,
    },
  };
  if (typeof source !== 'string' || !/^[a-f0-9]{40}$/u.test(source))
    throw new Error('stage9_workload.source');
  try {
    result.workload = validateWorkload(load, inference, source);
    result.feature_comparison = validateFeatureLoad(baseline, load, inference, source);
    if (
      resources?.source_revision !== source ||
      resources.status !== 'passed' ||
      resources.sampling !== 'before_and_after_browser' ||
      resources.samples !== 2 ||
      resources.observations?.length !== 2 ||
      !resources.observations[0] ||
      !resources.observations[1] ||
      resources.final_database?.queued_runs !== 0 ||
      resources.final_database.active_runs !== 0 ||
      resources.final_database.uncertain_runs !== 0 ||
      validateResourceSamples(resources.observations, false).last_elapsed_ms !==
        resources.last_elapsed_ms
    )
      return result;
  } catch (error) {
    if (!/^stage9_(workload|resources)\./u.test(error.message)) throw error;
    return result;
  }
  if (
    serverOff?.source_revision !== source ||
    serverOn?.source_revision !== source ||
    serverOff.status !== 'collected' ||
    serverOn.status !== 'collected' ||
    !completeTimings(serverOff.samples?.off, true) ||
    !completeTimings(serverOn.samples?.idle, true) ||
    !completeTimings(serverOn.samples?.busy, true) ||
    !completeTimings(baseline.sample, false) ||
    !completeTimings(load.idle, false) ||
    !completeTimings(load.busy, false)
  )
    return result;
  result.workload_absolute = {
    ...result.workload_absolute,
    status: 'passed',
    requests: 240,
    feature_off_p95_ms: baseline.sample.latency_p95_ms,
    idle_p95_ms: load.idle.latency_p95_ms,
    busy_p95_ms: load.busy.latency_p95_ms,
  };
  if (policy === 'absolute' || result.feature_comparison.status === 'passed')
    result.status = 'passed';
  return result;
}

export function validateSoak(soak, source) {
  if (
    soak?.source_revision !== source ||
    soak.status !== 'passed' ||
    soak.expected_cycles !== 100 ||
    soak.completed_cycles !== 100 ||
    soak.successful_reads !== 8000 ||
    soak.health_checks !== 200 ||
    soak.cleared_views !== 100 ||
    !Number.isSafeInteger(soak.duration_ms) ||
    soak.duration_ms < 3600000 ||
    soak.duration_ms > 4200000 ||
    !Array.isArray(soak.samples) ||
    soak.samples.length !== 100
  )
    throw new Error('stage9_workload.soak_incomplete');
  let previous = -1;
  for (const [index, sample] of soak.samples.entries()) {
    if (
      sample.cycle !== index + 1 ||
      !Number.isSafeInteger(sample.elapsed_ms) ||
      sample.elapsed_ms <= previous ||
      sample.elapsed_ms > soak.duration_ms ||
      !Number.isInteger(sample.read_p95_ms) ||
      sample.read_p95_ms < 1 ||
      sample.read_p95_ms > 10000
    )
      throw new Error('stage9_workload.soak_sample');
    previous = sample.elapsed_ms;
  }
  return {
    status: 'passed',
    source_revision: source,
    duration_ms: soak.duration_ms,
    completed_cycles: 100,
    successful_reads: 8000,
    health_checks: 200,
    cleared_views: 100,
    scope: soak.scope,
    release_accepted: false,
  };
}
