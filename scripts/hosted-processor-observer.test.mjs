import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertHostedObserverEnvironment,
  startHostedProcessorObserver,
} from './hosted-processor-observer.mjs';

test('metadata observer refuses workstation, untrusted runner and noncanonical source before I/O', async () => {
  const valid = {
    GITHUB_ACTIONS: 'true',
    RUNNER_ENVIRONMENT: 'github-hosted',
    GITHUB_SHA: 'a'.repeat(40),
  };
  assert.doesNotThrow(() => assertHostedObserverEnvironment(valid));
  for (const changed of [
    { GITHUB_ACTIONS: undefined },
    { RUNNER_ENVIRONMENT: 'self-hosted' },
    { GITHUB_SHA: 'main' },
  ]) {
    await assert.rejects(
      startHostedProcessorObserver({ ...valid, ...changed }),
      /observer_runner_required/u,
    );
  }
});

test('private completion signal is limited to the Stage 9 hosted workload', async () => {
  const environment = {
    GITHUB_ACTIONS: 'true',
    RUNNER_ENVIRONMENT: 'github-hosted',
    GITHUB_SHA: 'a'.repeat(40),
    GITHUB_WORKFLOW: 'stage9-workload',
    SP_STAGE9_WORKLOAD: 'true',
  };
  await assert.rejects(
    startHostedProcessorObserver({ ...environment, SP_STAGE9_WORKLOAD: undefined }, '/absolute'),
    /observer_signal_scope/u,
  );
  await assert.rejects(
    startHostedProcessorObserver(environment, 'relative'),
    /observer_signal_scope/u,
  );
});
