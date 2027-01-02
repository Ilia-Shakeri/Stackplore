import { hostedProfileIdentity } from './check-hosted-processor-linux.mjs';

export function verifyHostedMeasurement(part, revision, reject) {
  if (
    part?.source_revision !== revision ||
    part.status !== 'passed' ||
    part.stopped !== true ||
    part.postgres_stopped !== true ||
    Object.entries(hostedProfileIdentity).some(([key, value]) => part[key] !== value)
  )
    reject();
  const usage = part.resources;
  const runner = part.runner;
  if (
    !usage ||
    !Number.isSafeInteger(usage.peak_rss_bytes) ||
    usage.peak_rss_bytes < 1 ||
    usage.peak_rss_bytes > 8 * 1024 ** 3 ||
    !Number.isFinite(usage.cpu_seconds) ||
    usage.cpu_seconds < 0 ||
    !runner ||
    runner.platform !== 'linux' ||
    runner.architecture !== 'x64' ||
    !Number.isInteger(runner.logical_cpus) ||
    runner.logical_cpus < 1 ||
    runner.logical_cpus > 256 ||
    typeof runner.processor !== 'string' ||
    runner.processor.trim() !== runner.processor ||
    !/^[\w ().@+-]{1,128}$/u.test(runner.processor) ||
    !Number.isSafeInteger(runner.host_memory_bytes) ||
    runner.host_memory_bytes < 1
  )
    reject();
  return {
    peak_rss_bytes: usage.peak_rss_bytes,
    cpu_seconds: usage.cpu_seconds,
    runner: {
      platform: runner.platform,
      architecture: runner.architecture,
      logical_cpus: runner.logical_cpus,
      processor: runner.processor,
      host_memory_bytes: runner.host_memory_bytes,
    },
  };
}
