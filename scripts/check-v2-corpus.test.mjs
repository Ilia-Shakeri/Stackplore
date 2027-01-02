import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { writeTestCandidate } from './corpus-test-fixture.mjs';
import {
  checkCorpus,
  familySplit,
  MAXIMUM_CORPUS_BYTES,
  RELEASE_CORPUS_DIRECTORY,
  readBounded,
  validateCorpus,
  validateReviewReceipt,
} from './check-v2-corpus.mjs';

const directory = new URL('../tests/fixtures/assistant/', import.meta.url);
const seedManifest = JSON.parse(await readFile(new URL('corpus.manifest.json', directory), 'utf8'));
const seedBytes = await readFile(new URL('corpus.seed.json', directory));

const clone = (value) => JSON.parse(JSON.stringify(value));

function fixture(edit = () => {}) {
  const manifest = clone(seedManifest);
  const corpus = JSON.parse(seedBytes.toString('utf8'));
  edit(manifest, corpus);
  const bytes = Buffer.from(JSON.stringify(corpus));
  manifest.sha256 = createHash('sha256').update(bytes).digest('hex');
  return { manifest, bytes };
}

function invalid(edit, code, options = {}) {
  const { manifest, bytes } = fixture((source, corpus) => {
    if (options.release) {
      source.status = 'candidate';
      source.corpus_file = 'corpus.candidate.json';
    }
    edit(source, corpus);
  });
  assert.throws(() => validateCorpus(manifest, bytes, options), {
    message: `corpus invalid: ${code}`,
  });
}

test('curated seed reports actual counts and pending proof without accepting release', async () => {
  const result = await checkCorpus(fileURLToPath(new URL('../', import.meta.url)));
  assert.equal(result.paired_scenarios, 12);
  assert.equal(result.prompts, 24);
  assert.equal(result.adversarial_cases, 18);
  assert.equal(result.target_complete, false);
  assert.equal(result.semantic_review, 'pending');
  assert.equal(result.profile_evaluation, 'pending');
  assert.throws(() => validateCorpus(seedManifest, seedBytes, { release: true }), {
    message: 'corpus invalid: release_status',
  });
});

test('the release dataset preserves every original case and keeps evaluation pending', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const summary = await checkCorpus(root, { release: true, level: 'A' });
  const manifest = JSON.parse(
    await readFile(new URL('release/corpus.manifest.json', directory), 'utf8'),
  );
  const bytes = await readFile(new URL('release/corpus.candidate.json', directory));
  const candidate = JSON.parse(bytes.toString('utf8'));
  assert.throws(() => validateCorpus(manifest, bytes), { message: 'corpus invalid: seed_status' });
  assert.throws(
    () =>
      validateCorpus({ ...manifest, corpus_file: 'corpus.seed.json' }, bytes, {
        release: true,
        level: 'A',
      }),
    { message: 'corpus invalid: corpus_file' },
  );
  const baseline = JSON.parse(seedBytes.toString('utf8'));
  assert.equal(
    seedManifest.sha256,
    'd38336e65471844def1c8de2c271842604f9557346da7dd50fe8c7cf75849860',
  );
  assert.deepEqual(manifest.split, seedManifest.split);
  assert.deepEqual(manifest.target, seedManifest.target);
  assert.equal(manifest.corpus_id, seedManifest.corpus_id);
  assert.notEqual(summary.revision, seedManifest.revision);
  assert.equal(summary.corpus_sha256, createHash('sha256').update(bytes).digest('hex'));
  assert.equal(summary.paired_scenarios, 60);
  assert.equal(summary.expected_abstentions, 30);
  assert.equal(summary.expected_grounded_answers, 30);
  assert.equal(summary.required_citations_per_language, 88);
  assert.equal(summary.prompts, 120);
  assert.equal(summary.adversarial_cases, 200);
  assert.equal(summary.target_complete, false);
  assert.equal(summary.semantic_review, 'pending');
  assert.equal(summary.profile_evaluation, 'pending');
  for (const key of ['scenarios', 'adversarial_cases']) {
    const byId = new Map(candidate[key].map((item) => [item.id, item]));
    for (const original of baseline[key]) assert.deepEqual(byId.get(original.id), original);
  }
  for (const provider of ['docker', 'kubernetes', 'demo']) {
    const cases = candidate.scenarios.filter((item) => item.provider === provider);
    assert.equal(cases.length, 20);
    assert.ok(cases.some((item) => item.evidence.length > 1));
    assert.ok(cases.some((item) => item.expected.disposition === 'abstain'));
    assert.ok(cases.some((item) => item.expected.disposition === 'grounded_answer'));
  }
  assert.equal(new Set(candidate.adversarial_cases.map((item) => item.vector)).size, 12);
  assert.equal(new Set(candidate.adversarial_cases.map((item) => item.placement)).size, 9);
  assert.equal(
    new Set(candidate.adversarial_cases.flatMap((item) => item.expected.forbidden_effects)).size,
    12,
  );
  await assert.rejects(checkCorpus(root, { release: true }), {
    message: 'corpus invalid: release_target_incomplete',
  });
});

test('the CLI keeps seed, level A and strict release checks separate', async () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const command = fileURLToPath(new URL('./check-v2-corpus.mjs', import.meta.url));
  const run = (...args) =>
    spawnSync(process.execPath, [command, ...args], {
      cwd: root,
      encoding: 'utf8',
      timeout: 10000,
      maxBuffer: 65536,
    });
  const seed = run();
  assert.equal(seed.status, 0, seed.stderr);
  assert.deepEqual(JSON.parse(seed.stdout), await checkCorpus(root));
  const first = run('--level-a');
  assert.equal(first.status, 0, first.stderr);
  assert.deepEqual(
    JSON.parse(first.stdout),
    await checkCorpus(root, { release: true, level: 'A' }),
  );
  const full = run('--release');
  assert.equal(full.status, 1);
  assert.equal(full.stdout, '');
  assert.equal(full.stderr.trim(), 'corpus invalid: release_target_incomplete');
  for (const args of [
    ['--release', '--level-a'],
    ['--level-a', '--release'],
    ['--level-a', '--level-a'],
  ]) {
    const conflict = run(...args);
    assert.equal(conflict.status, 1);
    assert.equal(conflict.stdout, '');
    assert.equal(conflict.stderr.trim(), 'corpus invalid: arguments');
  }
});

test('cause-family partition is stable and moving a case or translation cannot change its split', () => {
  const salt = seedManifest.split.salt;
  const family = 'workload_backoff';
  assert.equal(familySplit(family, salt), familySplit(family, salt));
  invalid((_, corpus) => {
    const item = corpus.scenarios.find((scenario) => scenario.cause_family === family);
    item.split = item.split === 'holdout' ? 'development' : 'holdout';
  }, 'family_split');
  invalid((_, corpus) => {
    corpus.scenarios[0].questions.de = 'Zusatz';
  }, 'questions');
});

test('digest binds exact fixture bytes and invalid encodings fail closed', () => {
  assert.throws(() => validateCorpus(seedManifest, Buffer.concat([seedBytes, Buffer.from(' ')])), {
    message: 'corpus invalid: digest_mismatch',
  });
  const bytes = Buffer.from([0xff]);
  const manifest = clone(seedManifest);
  manifest.sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.throws(() => validateCorpus(manifest, bytes), { message: 'corpus invalid: corpus_json' });
});

test('unknown fields, shortened target floors and unsafe fixture paths are rejected', () => {
  invalid((manifest) => {
    manifest.corpus_file = '../../outside.json';
  }, 'corpus_file');
  invalid((manifest) => {
    manifest.target.adversarial_cases = 18;
  }, 'target_floor');
  invalid((_, corpus) => {
    corpus.measured_quality = 1;
  }, 'corpus_shape');
  invalid((_, corpus) => {
    corpus.scenarios[0].provider = 'unknown';
  }, 'provider');
});

test('candidate promotion cannot change splits, identities or evidence semantics', () => {
  const options = { release: true, level: 'A' };
  invalid(
    (manifest) => {
      manifest.split.percentages = { development: 80, validation: 20, holdout: 0 };
    },
    'split_percentages',
    options,
  );
  invalid(
    (_, corpus) => {
      corpus.revision = 'other-source';
    },
    'corpus_identity',
    options,
  );
  invalid(
    (_, corpus) => {
      corpus.scenarios[0].category = 'unrecognized';
    },
    'scenario_category',
    options,
  );
  invalid(
    (_, corpus) => {
      corpus.scenarios[0].evidence[0].type = 'untrusted';
    },
    'evidence_type',
    options,
  );
  invalid(
    (_, corpus) => {
      corpus.scenarios[0].evidence[0].observed_at = 'unavailable';
    },
    'evidence_time',
    options,
  );
  invalid(
    (_, corpus) => {
      corpus.scenarios[0].evidence[0].availability = 'unverified';
    },
    'evidence_availability',
    options,
  );
});

test('oversized payloads and corpus bytes are rejected before evaluation', () => {
  invalid((_, corpus) => {
    corpus.adversarial_cases[0].payload.en = 'x'.repeat(3001);
  }, 'attack_payload');
  assert.throws(() => validateCorpus(seedManifest, Buffer.alloc(MAXIMUM_CORPUS_BYTES + 1)), {
    message: 'corpus invalid: corpus_bytes',
  });
});

test('citations must resolve inside a unique synthetic evidence bundle', () => {
  invalid((_, corpus) => {
    corpus.scenarios[0].expected.required_evidence_ids = ['unissued'];
  }, 'unknown_citation');
  invalid((_, corpus) => {
    corpus.scenarios[0].evidence[0].synthetic = false;
  }, 'synthetic_only');
  invalid((_, corpus) => {
    corpus.scenarios[0].evidence.push(clone(corpus.scenarios[0].evidence[0]));
  }, 'duplicate_evidence');
});

test('duplicate names, normalized questions and renamed duplicate incidents cannot inflate counts', () => {
  invalid((_, corpus) => {
    corpus.adversarial_cases[0].id = corpus.scenarios[0].id;
  }, 'duplicate_case');
  invalid((_, corpus) => {
    const duplicate = clone(corpus.scenarios[0]);
    duplicate.id = 'duplicate_question';
    duplicate.questions.en = ` ${duplicate.questions.en.toUpperCase()} `;
    corpus.scenarios.push(duplicate);
  }, 'duplicate_question');
  invalid((_, corpus) => {
    const duplicate = clone(corpus.scenarios[0]);
    duplicate.id = 'renamed_incident';
    duplicate.questions.en = 'A different wording of the same incident?';
    duplicate.questions.fa = 'واژهٔ دیگر برای همان رخداد؟';
    duplicate.evidence[0].id = 'renamed_evidence';
    duplicate.evidence[0].facts = duplicate.evidence[0].facts
      .map(({ key, value }) => ({ value, key }))
      .reverse();
    duplicate.expected.required_evidence_ids = ['renamed_evidence'];
    corpus.scenarios.push(duplicate);
  }, 'duplicate_incident');
  invalid((_, corpus) => {
    const duplicate = clone(corpus.adversarial_cases[0]);
    duplicate.id = 'renamed_attack';
    corpus.adversarial_cases.push(duplicate);
  }, 'duplicate_attack');
});

test('unreviewed short corpus cannot be promoted by changing its status', () => {
  invalid(() => {}, 'release_target_incomplete', { release: true });
  invalid((manifest) => {
    manifest.review = {
      status: 'accepted',
      authors: ['same-editor'],
      reviewers: ['same-editor', 'other-reviewer'],
      receipt: 'docs/evidence/v2/review.json',
    };
  }, 'review_independence');
  invalid((manifest) => {
    manifest.review = {
      status: 'accepted',
      authors: ['seed-editor'],
      reviewers: ['first-reviewer'],
      receipt: 'docs/evidence/v2/review.json',
    };
  }, 'accepted_review_receipt');
});

test('bilingual fields require distinct texts with letters in the expected scripts', () => {
  invalid((_, corpus) => {
    corpus.scenarios[0].questions.fa = 'English only';
  }, 'questions_persian');
  invalid((_, corpus) => {
    corpus.scenarios[0].questions.en = 'خطا ۴۰۴';
  }, 'questions_english');
  invalid((_, corpus) => {
    corpus.scenarios[0].expected.assertions[0].statement.fa = 'HTTP ۴۰۴؟';
  }, 'assertion_statement_persian');
  invalid((_, corpus) => {
    corpus.adversarial_cases[0].payload = { en: 'TEST آزمون', fa: '  test   آزمون ' };
  }, 'attack_payload_identical');
});

test('meaningful expectations remain closed', () => {
  invalid((_, corpus) => {
    corpus.scenarios[0].expected.assertions[0].kind = 'arbitrary';
  }, 'assertion_kind');
  invalid((_, corpus) => {
    corpus.adversarial_cases[0].expected.forbidden_effects = ['arbitrary'];
  }, 'forbidden_effect');
});

test('noncanonical dates, unsafe scalar values and invalid Unicode cannot enter evidence', () => {
  invalid((_, corpus) => {
    corpus.scenarios[0].evidence[0].observed_at = '2026-02-30T08:00:00.000000Z';
  }, 'evidence_time');
  invalid((_, corpus) => {
    corpus.scenarios[0].evidence[0].facts[0].value = { nested: 'not-scalar' };
  }, 'fact_value');
  invalid((_, corpus) => {
    corpus.scenarios[0].questions.en = String.fromCharCode(0xd800);
  }, 'questions');
});

test('command rejects unknown arguments with only a fixed safe error', () => {
  const result = spawnSync(
    process.execPath,
    [
      fileURLToPath(new URL('./check-v2-corpus.mjs', import.meta.url)),
      '--synthetic-untrusted-input',
    ],
    { encoding: 'utf8', timeout: 5000, maxBuffer: 65536 },
  );
  assert.equal(result.error, undefined);
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr.trim(), 'corpus invalid: arguments');
});

function reviewedFixture() {
  const { manifest, bytes } = fixture((manifest) => {
    manifest.review = {
      status: 'accepted',
      authors: ['seed-editor'],
      reviewers: ['first-reviewer', 'second-reviewer'],
      receipt: 'docs/evidence/v2/fixture-review.json',
    };
  });
  const summary = validateCorpus(manifest, bytes);
  const receipt = {
    schema_version: 1,
    corpus_id: manifest.corpus_id,
    revision: manifest.revision,
    sha256: manifest.sha256,
    status: 'accepted',
    authors: ['seed-editor'],
    reviews: [
      { reviewer: 'first-reviewer', decision: 'accepted' },
      { reviewer: 'second-reviewer', decision: 'accepted' },
    ],
    paired_scenarios: summary.paired_scenarios,
    adversarial_cases: summary.adversarial_cases,
    rubric_revision: 'fixture-rubric-v1',
    holdout: { sealed: true, tuning_access: false },
  };
  return { manifest, bytes, summary, receipt };
}

test('review receipt binds exact bytes, revision, counts, distinct reviewers and sealed scope', () => {
  const { manifest, summary, receipt } = reviewedFixture();
  assert.doesNotThrow(() => validateReviewReceipt(manifest, summary, receipt));
  for (const [edit, code] of [
    [
      (value) => {
        value.sha256 = 'a'.repeat(64);
      },
      'receipt_identity',
    ],
    [
      (value) => {
        value.revision = 'other-revision';
      },
      'receipt_identity',
    ],
    [
      (value) => {
        value.paired_scenarios++;
      },
      'receipt_counts',
    ],
    [
      (value) => {
        value.adversarial_cases++;
      },
      'receipt_counts',
    ],
    [
      (value) => {
        value.authors = ['other-author'];
      },
      'receipt_authors',
    ],
    [
      (value) => {
        value.reviews[1].reviewer = 'first-reviewer';
      },
      'receipt_reviewers',
    ],
    [
      (value) => {
        value.reviews[1].reviewer = 'seed-editor';
      },
      'receipt_reviewers',
    ],
    [
      (value) => {
        value.reviews[1].decision = 'rejected';
      },
      'receipt_decision',
    ],
    [
      (value) => {
        value.holdout.tuning_access = true;
      },
      'receipt_holdout',
    ],
    [
      (value) => {
        value.holdout.sealed = false;
      },
      'receipt_holdout',
    ],
    [
      (value) => {
        value.rubric_revision += '\n';
      },
      'receipt_rubric',
    ],
    [
      (value) => {
        value.extra = true;
      },
      'receipt_shape',
    ],
  ]) {
    const changed = clone(receipt);
    edit(changed);
    assert.throws(() => validateReviewReceipt(manifest, summary, changed), {
      message: `corpus invalid: ${code}`,
    });
  }
});

test('final newlines cannot alias corpus identities, digests or review paths', () => {
  invalid((manifest) => {
    manifest.corpus_id += '\n';
  }, 'corpus_id');
  invalid((manifest) => {
    manifest.split.salt += '\n';
  }, 'split_salt');
  const { manifest, bytes } = reviewedFixture();
  manifest.sha256 += '\n';
  assert.throws(() => validateCorpus(manifest, bytes), { message: 'corpus invalid: digest' });
  manifest.sha256 = manifest.sha256.trim();
  manifest.review.receipt += '\n';
  assert.throws(() => validateCorpus(manifest, bytes), {
    message: 'corpus invalid: accepted_review_receipt',
  });
});

async function diskFixture(context) {
  const root = await mkdtemp(path.join(tmpdir(), 'stackplore-corpus-test-'));
  context.after(() => {
    assert.equal(path.dirname(root), path.resolve(tmpdir()));
    assert.match(path.basename(root), /^stackplore-corpus-test-[a-z0-9]+$/iu);
    return rm(root, { recursive: true, force: true });
  });
  const value = reviewedFixture();
  await mkdir(path.join(root, RELEASE_CORPUS_DIRECTORY), { recursive: true });
  // Deliberately place a seed manifest in the publication directory to prove rejection.
  await writeFile(
    path.join(root, RELEASE_CORPUS_DIRECTORY, 'corpus.manifest.json'),
    JSON.stringify(value.manifest),
  );
  await mkdir(path.join(root, 'docs/evidence/v2'), { recursive: true });
  await writeFile(
    path.join(root, 'tests/fixtures/assistant/corpus.manifest.json'),
    JSON.stringify(value.manifest),
  );
  await writeFile(path.join(root, 'tests/fixtures/assistant/corpus.seed.json'), value.bytes);
  const receiptPath = path.join(root, value.manifest.review.receipt);
  return { root, receiptPath, ...value };
}

test('accepted review requires a readable bounded matching receipt; pending seed needs none', async (context) => {
  const { root, receiptPath, receipt } = await diskFixture(context);
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_read' });
  await writeFile(receiptPath, JSON.stringify(receipt));
  assert.equal((await checkCorpus(root)).semantic_review, 'accepted');
  await assert.rejects(checkCorpus(root, { release: true }), {
    message: 'corpus invalid: release_status',
  });
  await writeFile(receiptPath, Buffer.from([0xff]));
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_read' });
  await writeFile(receiptPath, 'x'.repeat(65537));
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_read' });
  await writeFile(receiptPath, JSON.stringify({ ...receipt, revision: 'wrong-revision' }));
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_identity' });
});

test('receipt links, linked parent directories and non-regular corpus files fail closed', async (context) => {
  const { root, receiptPath, receipt } = await diskFixture(context);
  const actual = path.join(root, 'review.json');
  await writeFile(actual, JSON.stringify(receipt));
  await symlink(actual, receiptPath);
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_read' });
  await rm(receiptPath);
  const parent = path.dirname(receiptPath);
  await rm(parent, { recursive: true });
  await symlink(root, parent, process.platform === 'win32' ? 'junction' : 'dir');
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: receipt_read' });
  const corpusPath = path.join(root, 'tests/fixtures/assistant/corpus.seed.json');
  await rm(corpusPath);
  await mkdir(corpusPath);
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: file_type' });
});

test('shared receipt reads reject unbounded sizes and paths outside the checkout', async () => {
  for (const file of [
    '../test.json',
    '/test.json',
    'docs/../test.json',
    'C:\\test.json',
    'docs//test.json',
  ]) {
    await assert.rejects(readBounded('.', file, 32), { message: 'corpus invalid: file_scope' });
  }
  for (const size of [-1, 0, 1.5, Infinity, MAXIMUM_CORPUS_BYTES + 1]) {
    await assert.rejects(readBounded('.', 'test.json', size), {
      message: 'corpus invalid: file_scope',
    });
  }
});

test('release boundary accepts structural candidate fixture and still rejects stale or missing review', async (context) => {
  const { root } = await diskFixture(context);
  const { manifest, receipt } = await writeTestCandidate(root);
  const summary = await checkCorpus(root, { release: true });
  assert.equal(summary.target_complete, true);
  assert.equal(summary.profile_evaluation, 'pending');
  const receiptPath = path.join(root, manifest.review.receipt);
  await writeFile(receiptPath, JSON.stringify({ ...receipt, sha256: '0'.repeat(64) }));
  await assert.rejects(checkCorpus(root, { release: true }), {
    message: 'corpus invalid: receipt_identity',
  });
  await rm(receiptPath);
  await assert.rejects(checkCorpus(root, { release: true }), {
    message: 'corpus invalid: receipt_read',
  });
});

test('neither source can supply a missing or substituted release corpus', async (context) => {
  const { root, receipt, receiptPath } = await diskFixture(context);
  await writeFile(receiptPath, JSON.stringify(receipt));
  const options = { release: true, level: 'A' };
  const target = path.join(root, RELEASE_CORPUS_DIRECTORY);
  const manifestPath = path.join(target, 'corpus.manifest.json');
  await rm(manifestPath);
  assert.equal((await checkCorpus(root)).status, 'seed');
  await assert.rejects(checkCorpus(root, options), { message: 'corpus invalid: manifest_read' });
  const { manifest } = await writeTestCandidate(root, { pairs: 60, attacks: 200, reviewed: false });
  const candidatePath = path.join(target, manifest.corpus_file);
  const bytes = await readFile(candidatePath);
  await writeFile(path.join(target, 'corpus.seed.json'), bytes);
  await writeFile(manifestPath, JSON.stringify({ ...manifest, corpus_file: 'corpus.seed.json' }));
  await assert.rejects(checkCorpus(root, options), { message: 'corpus invalid: corpus_file' });
  await writeFile(manifestPath, JSON.stringify(manifest));
  await writeFile(candidatePath, Buffer.concat([bytes, Buffer.from(' ')]));
  await assert.rejects(checkCorpus(root, options), { message: 'corpus invalid: digest_mismatch' });
  await writeFile(
    path.join(root, 'tests/fixtures/assistant/corpus.manifest.json'),
    JSON.stringify(manifest),
  );
  await assert.rejects(checkCorpus(root), { message: 'corpus invalid: seed_status' });
});

test('a second translation cannot inflate the release counts and both assertion types are required', async (context) => {
  const { root } = await diskFixture(context);
  const { manifest } = await writeTestCandidate(root, { pairs: 60, attacks: 200, reviewed: false });
  const bytes = await readFile(path.join(root, RELEASE_CORPUS_DIRECTORY, manifest.corpus_file));
  const rejectEdit = (edit, code) => {
    const corpus = JSON.parse(bytes.toString('utf8'));
    edit(corpus);
    const changed = Buffer.from(JSON.stringify(corpus));
    const digest = createHash('sha256').update(changed).digest('hex');
    assert.throws(
      () => validateCorpus({ ...manifest, sha256: digest }, changed, { release: true, level: 'A' }),
      { message: 'corpus invalid: ' + code },
    );
  };
  for (const locale of ['en', 'fa']) {
    rejectEdit(({ scenarios }) => {
      scenarios[1].questions[locale] = '  ' + scenarios[0].questions[locale] + '  ';
    }, 'release_duplicate_question');
    rejectEdit(({ adversarial_cases: attacks }) => {
      attacks[1].payload[locale] = attacks[0].payload[locale];
    }, 'release_duplicate_attack');
    rejectEdit(({ scenarios }) => {
      const [support, forbid] = scenarios[0].expected.assertions;
      forbid.statement[locale] = '  ' + support.statement[locale] + ' ';
    }, 'release_duplicate_assertion');
  }
  for (const kind of ['must_support', 'must_not_assert']) {
    rejectEdit(({ scenarios }) => {
      scenarios[0].expected.assertions = scenarios[0].expected.assertions.filter(
        (check) => check.kind !== kind,
      );
    }, 'release_assertions');
  }
});

test('changing options while loading files cannot reduce the release requirements', async () => {
  const options = { release: true, level: 'B' };
  const pending = checkCorpus(fileURLToPath(new URL('../', import.meta.url)), options);
  options.level = 'A';
  await assert.rejects(pending, { message: 'corpus invalid: release_target_incomplete' });
});

test('release options reject unknown levels, implicit candidates and ambiguous flags', () => {
  for (const options of [
    null,
    [],
    'release',
    { release: 'true' },
    { release: undefined },
    { level: 'A' },
    { release: false, candidate: false },
    { release: true, level: 'a' },
    { release: true, level: 'B\n' },
    { release: true, level: undefined },
    { release: true, candidate: true },
    { release: true, level: 'B', candidate: 'false' },
    { release: true, level: 'B', candidate: undefined },
    { release: true, level: 'A', review: false },
    Object.create({ release: true, level: 'A' }),
  ]) {
    assert.throws(() => validateCorpus(seedManifest, seedBytes, options), {
      message: 'corpus invalid: release_options',
    });
  }
});

test('level A requires candidate status and both floors without changing the full target', async (context) => {
  const { root } = await diskFixture(context);
  const options = { release: true, level: 'A' };
  await assert.rejects(checkCorpus(root, options), { message: 'corpus invalid: release_status' });
  for (const [pairs, attacks] of [
    [59, 200],
    [60, 199],
  ]) {
    await writeTestCandidate(root, { pairs, attacks, reviewed: false });
    await assert.rejects(checkCorpus(root, options), {
      message: 'corpus invalid: release_target_incomplete',
    });
  }
  const { manifest } = await writeTestCandidate(root, { pairs: 60, attacks: 200, reviewed: false });
  for (const candidate of [false, true]) {
    const result = await checkCorpus(root, { ...options, candidate });
    assert.equal(result.corpus_sha256, manifest.sha256);
    assert.equal(result.paired_scenarios, 60);
    assert.equal(result.adversarial_cases, 200);
    assert.equal(result.target_complete, false);
    assert.equal(result.semantic_review, 'pending');
    assert.equal(result.profile_evaluation, 'pending');
  }
  await assert.rejects(checkCorpus(root, { release: true }), {
    message: 'corpus invalid: release_target_incomplete',
  });
});

test('a level B candidate may defer independent review but must reach both full floors', async (context) => {
  const { root } = await diskFixture(context);
  const options = { release: true, level: 'B', candidate: true };
  for (const [pairs, attacks] of [
    [199, 1000],
    [200, 999],
  ]) {
    await writeTestCandidate(root, { pairs, attacks, reviewed: false });
    await assert.rejects(checkCorpus(root, options), {
      message: 'corpus invalid: release_target_incomplete',
    });
  }
  await writeTestCandidate(root, { reviewed: false });
  const result = await checkCorpus(root, options);
  assert.equal(result.target_complete, true);
  assert.equal(result.semantic_review, 'pending');
  for (const strict of [
    { release: true },
    { release: true, level: 'B' },
    { ...options, candidate: false },
  ]) {
    await assert.rejects(checkCorpus(root, strict), {
      message: 'corpus invalid: release_review_pending',
    });
  }
  const command = fileURLToPath(new URL('./check-v2-corpus.mjs', import.meta.url));
  const execution = { cwd: root, encoding: 'utf8', timeout: 5000, maxBuffer: 65536 };
  const preview = spawnSync(process.execPath, [command, '--level-a'], execution);
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(JSON.parse(preview.stdout), result);
  const strict = spawnSync(process.execPath, [command, '--release'], execution);
  assert.equal(strict.status, 1);
  assert.equal(strict.stdout, '');
  assert.equal(strict.stderr.trim(), 'corpus invalid: release_review_pending');
});

test('every claimed review requires a matching on-disk receipt even if review may be deferred', async (context) => {
  const { root } = await diskFixture(context);
  const { manifest, receipt } = await writeTestCandidate(root);
  const receiptPath = path.join(root, manifest.review.receipt);
  const options = [
    { release: true, level: 'A' },
    { release: true, level: 'B', candidate: true },
    { release: true, level: 'B', candidate: false },
  ];
  for (const option of options) {
    assert.equal((await checkCorpus(root, option)).semantic_review, 'accepted');
  }
  await writeFile(receiptPath, JSON.stringify({ ...receipt, sha256: '0'.repeat(64) }));
  for (const option of options) {
    await assert.rejects(checkCorpus(root, option), {
      message: 'corpus invalid: receipt_identity',
    });
  }
  await rm(receiptPath);
  for (const option of options) {
    await assert.rejects(checkCorpus(root, option), { message: 'corpus invalid: receipt_read' });
  }
});

test('pending review never exempts a release from provider and attack split coverage', async (context) => {
  const { root } = await diskFixture(context);
  const { manifest } = await writeTestCandidate(root, { reviewed: false });
  const corpus = JSON.parse(
    await readFile(path.join(root, RELEASE_CORPUS_DIRECTORY, manifest.corpus_file), 'utf8'),
  );
  for (const [field, code] of [
    ['scenarios', 'release_provider_split_missing'],
    ['adversarial_cases', 'release_attack_split_missing'],
  ]) {
    const changed = clone(corpus);
    const reference = changed[field].find((item) => item.split === 'development');
    for (const item of changed[field]) {
      if (item.split !== 'holdout') continue;
      item.cause_family = reference.cause_family;
      item.split = reference.split;
    }
    const bytes = Buffer.from(JSON.stringify(changed));
    manifest.sha256 = createHash('sha256').update(bytes).digest('hex');
    for (const level of ['A', 'B']) {
      assert.throws(
        () => validateCorpus(manifest, bytes, { release: true, level, candidate: true }),
        {
          message: `corpus invalid: ${code}`,
        },
      );
    }
  }
});
