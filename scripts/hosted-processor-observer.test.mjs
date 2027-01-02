import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertHostedObserverEnvironment,
  hostedObservationLimit,
  startHostedProcessorObserver,
  summarizeAnswerShape,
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

test('observer budgets the three real dispatches per lifecycle cycle', () => {
  const lifecycle = {
    GITHUB_WORKFLOW: 'stage9-lifecycle',
    SP_STAGE9_REAL_LIFECYCLE: 'true',
  };
  assert.equal(hostedObservationLimit({ ...lifecycle, SP_STAGE9_REAL_LIFECYCLE_SHARD: '0' }), 9);
  assert.equal(hostedObservationLimit({ ...lifecycle, SP_STAGE9_REAL_LIFECYCLE_SHARD: '10' }), 30);
  assert.equal(hostedObservationLimit({ ...lifecycle, SP_STAGE9_REAL_LIFECYCLE_SHARD: '11' }), 8);
  assert.equal(
    hostedObservationLimit({
      ...lifecycle,
      GITHUB_WORKFLOW: 'verify',
      SP_STAGE9_REAL_LIFECYCLE_SHARD: '1',
    }),
    8,
  );
});

test('answer diagnostic retains only known kinds and counts', () => {
  assert.deepEqual(
    summarizeAnswerShape([
      { kind: 'facts', citations: ['e1', 'g1', 'e1', 'private-id'], text: 'private-text' },
      { kind: 'private-kind', citations: null },
    ]),
    [
      {
        kind: 'facts',
        form: 'literal',
        observation: 2,
        guidance: 1,
        other: 1,
        duplicates: 1,
        citation_array: true,
      },
      {
        kind: 'invalid',
        form: 'invalid',
        observation: 0,
        guidance: 0,
        other: 0,
        duplicates: 0,
        citation_array: false,
      },
    ],
  );
  assert.deepEqual(summarizeAnswerShape(Array(13).fill(null)), []);
});

test('resource quote diagnostics retain only fixed shape labels and counts', () => {
  const valid = { kind: 'facts', field: 'resource_id', citations: ['e12'] };
  const prose = { kind: 'gaps', text: 'private-value', citations: [] };
  const mixed = summarizeAnswerShape([prose], [valid]);
  assert.deepEqual(
    mixed.map((item) => item.form),
    ['resource_field', 'literal'],
  );
  assert.doesNotMatch(JSON.stringify(mixed), /private|e12|resource_id/u);
  assert.equal(summarizeAnswerShape([valid, valid]).length, 2);
  assert.deepEqual(summarizeAnswerShape(Array(12).fill(prose), [valid]), []);
  assert.deepEqual(summarizeAnswerShape([prose], null), []);
  const shape = summarizeAnswerShape([
    valid,
    { ...valid, text: 'private-value' },
    { ...valid, citations: ['g1'] },
    { ...valid, citations: ['e1', 'e2'] },
    { ...valid, kind: 'gaps' },
    { ...valid, field: 'private-field' },
    { ...valid, field: 'statement', text: 'private-value' },
    { ...valid, field: 'statement' },
    { ...valid, field: 'statement', text: 'private-value', citations: ['g1'] },
  ]);
  assert.deepEqual(
    shape.map((row) => row.form),
    [
      'resource_field',
      'invalid',
      'invalid',
      'invalid',
      'invalid',
      'invalid',
      'statement',
      'invalid',
      'invalid',
    ],
  );
  assert.doesNotMatch(JSON.stringify(shape), /private|e12|resource_id/u);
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
