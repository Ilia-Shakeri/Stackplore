function allowedCPUs(status) {
  const value = /^Cpus_allowed_list:\s+([0-9,-]{1,128})$/mu.exec(status)?.[1];
  if (!value) throw new Error('stage9_cpu.affinity');
  const cpus = [];
  for (const part of value.split(',')) {
    const match = /^(0|[1-9][0-9]{0,3})(?:-(0|[1-9][0-9]{0,3}))?$/u.exec(part);
    if (!match) throw new Error('stage9_cpu.affinity');
    const start = Number(match[1]),
      end = Number(match[2] ?? match[1]);
    if (end < start || end - start > 3) throw new Error('stage9_cpu.affinity');
    for (let id = start; id <= end; id++) {
      if (cpus.includes(id) || cpus.length === 4) throw new Error('stage9_cpu.affinity');
      cpus.push(id);
    }
  }
  cpus.sort((a, b) => a - b);
  return cpus;
}

// Keep both threads of a visible core on one side of the load comparison.
function balancedOrder(cpus, topology) {
  if (!Array.isArray(topology) || topology.length !== cpus.length) return cpus;
  const pairs = new Map();
  for (const cpu of cpus) {
    const item = topology.find((entry) => entry.logical_cpu === cpu);
    if (!item || item.package_id === null || item.core_id === null) return cpus;
    const key = `${item.package_id}:${item.core_id}`;
    const pair = pairs.get(key) ?? [];
    pair.push(cpu);
    pairs.set(key, pair);
  }
  if (pairs.size !== 2) return cpus;
  for (const pair of pairs.values()) {
    if (pair.length !== 2) return cpus;
    for (const cpu of pair) {
      const siblings = topology.find((entry) => entry.logical_cpu === cpu).visible_siblings;
      if (siblings?.join(',') !== pair.join(',')) return cpus;
    }
  }
  return [...pairs.values()].flat();
}

export function workloadCPUSet(status, mode, profile = 'balanced', topology) {
  const cpus = allowedCPUs(status);
  if (cpus.length !== 4) throw new Error('stage9_cpu.four_cpus_required');
  if (mode !== 'load' && mode !== 'soak') throw new Error('stage9_cpu.mode');
  if (profile === 'isolated-client' || profile === 'read-priority') {
    if (mode !== 'load')
      throw new Error(`stage9_cpu.${profile.replaceAll('-', '_')}_requires_load`);
    const processorCPUs = profile === 'read-priority' ? 1 : 2;
    return {
      processor: cpus.slice(0, processorCPUs).join(','),
      application_database: cpus.slice(processorCPUs, 3).join(','),
      browser: String(cpus[3]),
      shared: null,
    };
  }
  if (profile !== 'balanced' && profile !== 'processor') throw new Error('stage9_cpu.profile');
  const balanced = mode === 'load' && profile === 'balanced';
  const order = balanced ? balancedOrder(cpus, topology) : cpus;
  const processorCPUs = balanced ? 2 : 3;
  return {
    processor: order.slice(0, processorCPUs).join(','),
    application_database_browser: order.slice(processorCPUs).join(','),
    shared: null,
  };
}

export function assertCPUSet(status, expected) {
  if (allowedCPUs(status).join(',') !== expected) throw new Error('stage9_cpu.ownership');
}

async function kernelText(read, path) {
  try {
    const value = await read(path);
    return typeof value === 'string' && value.length <= 4096 ? value.trim() : null;
  } catch {
    return null;
  }
}

function topologyID(value) {
  if (!/^(?:0|[1-9]\d{0,9})$/u.test(value ?? '')) return null;
  const id = Number(value);
  return id <= 2_147_483_647 ? id : null;
}

function threadSiblings(value, cpu, allowed) {
  if (!value) return null;
  const siblings = new Set();
  for (const part of value.split(',')) {
    const range = /^(0|[1-9]\d{0,8})(?:-(0|[1-9]\d{0,8}))?$/u.exec(part);
    if (!range) return null;
    const start = Number(range[1]);
    const end = Number(range[2] ?? range[1]);
    if (end < start) return null;
    for (const id of allowed) if (id >= start && id <= end) siblings.add(id);
  }
  return siblings.has(cpu) ? allowed.filter((id) => siblings.has(id)) : null;
}

function cpuBandwidth(value) {
  const fields = /^(max|[1-9]\d{0,11})[ \t]+([1-9]\d{0,8})$/u.exec(value ?? '');
  if (!fields) return null;
  return {
    quota_us: fields[1] === 'max' ? null : Number(fields[1]),
    period_us: Number(fields[2]),
  };
}

async function runnerBandwidth(read) {
  const memberships = await kernelText(read, '/proc/self/cgroup');
  const unified = memberships?.split('\n').filter((line) => line.startsWith('0::'));
  if (unified?.length !== 1) return null;
  const path = unified[0].slice(3);
  if (!path.startsWith('/') || path.length > 1024) return null;
  const parts = path === '/' ? [] : path.slice(1).split('/');
  if (
    parts.length > 16 ||
    parts.some((part) => part === '.' || part === '..' || !/^[\w.@+-]{1,255}$/u.test(part))
  )
    return null;

  const limits = await Promise.all(
    Array.from({ length: parts.length + 1 }, async (_, depth) => {
      const group = ['/sys/fs/cgroup', ...parts.slice(0, depth)].join('/');
      return cpuBandwidth(await kernelText(read, `${group}/cpu.max`));
    }),
  );
  const observed = limits.filter((limit) => limit !== null);
  if (observed.length === 0) return null;
  let tightest = null;
  for (const limit of observed) {
    if (limit.quota_us === null) continue;
    if (!tightest || limit.quota_us / limit.period_us < tightest.quota_us / tightest.period_us)
      tightest = limit;
  }
  return {
    observed_levels: observed.length,
    leaf: limits.at(-1),
    tightest_visible_limit: tightest,
  };
}

export async function workloadCPUEnvironment(status, read) {
  const allowed = allowedCPUs(status);
  if (allowed.length !== 4) throw new Error('stage9_cpu.four_cpus_required');
  const [topology, bandwidth, schedstats] = await Promise.all([
    Promise.all(
      allowed.map(async (cpu) => {
        const base = `/sys/devices/system/cpu/cpu${cpu}/topology`;
        const [physicalPackage, core, siblings] = await Promise.all([
          kernelText(read, `${base}/physical_package_id`),
          kernelText(read, `${base}/core_id`),
          kernelText(read, `${base}/thread_siblings_list`),
        ]);
        return {
          logical_cpu: cpu,
          package_id: topologyID(physicalPackage),
          core_id: topologyID(core),
          visible_siblings: threadSiblings(siblings, cpu, allowed),
        };
      }),
    ),
    runnerBandwidth(read),
    kernelText(read, '/proc/sys/kernel/sched_schedstats'),
  ]);
  return {
    topology_scope: 'runner_sysfs',
    topology,
    runner_cgroup_v2_cpu_bandwidth: bandwidth,
    schedstats_enabled: schedstats === '0' || schedstats === '1' ? schedstats === '1' : null,
  };
}
