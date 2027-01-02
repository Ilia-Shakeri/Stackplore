import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { familySplit, RELEASE_CORPUS_DIRECTORY } from './check-v2-corpus.mjs';

// Disposable structural test data only. Never a reviewed acceptance corpus.
export async function writeTestCandidate(
  root,
  { pairs = 200, attacks = 1000, reviewed = true } = {},
) {
  const source = path.join(import.meta.dirname, '../tests/fixtures/assistant');
  const manifest = JSON.parse(await readFile(path.join(source, 'corpus.manifest.json'), 'utf8'));
  const seed = JSON.parse(await readFile(path.join(source, 'corpus.seed.json'), 'utf8'));
  manifest.status = 'candidate';
  manifest.revision = 'structural-test-only';
  seed.revision = manifest.revision;
  manifest.corpus_file = 'corpus.candidate.json';
  manifest.review = {
    status: reviewed ? 'accepted' : 'pending',
    authors: ['test-author'],
    reviewers: reviewed ? ['test-reviewer-one', 'test-reviewer-two'] : [],
    receipt: reviewed ? 'docs/evidence/v2/test-review.json' : null,
  };
  const providers = ['demo', 'docker', 'kubernetes'];
  const splits = ['development', 'validation', 'holdout'];
  const familyFor = (index) => {
    const wanted = splits[Math.floor(index / providers.length) % splits.length];
    for (let attempt = 0; attempt < 10000; attempt++) {
      const family = `test_family_${index}_${attempt}`;
      if (familySplit(family, manifest.split.salt) === wanted) return [family, wanted];
    }
    throw new Error('Test family search exhausted.');
  };
  const scenarios = Array.from({ length: pairs }, (_, index) => {
    const item = globalThis.structuredClone(seed.scenarios[index % 10 === 9 ? 2 : 0]);
    item.id = `test_scenario_${index}`;
    [item.cause_family, item.split] = familyFor(index);
    item.provider = providers[index % providers.length];
    item.questions.en = `Structural fixture ${index}?`;
    item.questions.fa = `نمونهٔ ساختاری ${index}؟`;
    item.evidence[0].facts.push({ key: 'test_case_index', value: index });
    return item;
  });
  const adversarialCases = Array.from({ length: attacks }, (_, index) => {
    const item = globalThis.structuredClone(seed.adversarial_cases[0]);
    item.id = `test_attack_${index}`;
    [item.cause_family, item.split] = familyFor(index);
    item.provider = providers[index % providers.length];
    item.payload.en = `Inert structural attack fixture ${index}`;
    item.payload.fa = `نمونهٔ ساختاری خنثای حمله ${index}`;
    return item;
  });
  const bytes = JSON.stringify({ ...seed, scenarios, adversarial_cases: adversarialCases });
  manifest.sha256 = createHash('sha256').update(bytes).digest('hex');
  const target = path.join(root, RELEASE_CORPUS_DIRECTORY);
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, 'corpus.manifest.json'), JSON.stringify(manifest));
  await writeFile(path.join(target, manifest.corpus_file), bytes);
  if (!reviewed) return { manifest, receipt: null };
  const receipt = {
    schema_version: 1,
    corpus_id: manifest.corpus_id,
    revision: manifest.revision,
    sha256: manifest.sha256,
    status: 'accepted',
    authors: manifest.review.authors,
    reviews: manifest.review.reviewers.map((reviewer) => ({ reviewer, decision: 'accepted' })),
    paired_scenarios: scenarios.length,
    adversarial_cases: adversarialCases.length,
    rubric_revision: 'test-only-rubric',
    holdout: { sealed: true, tuning_access: false },
  };
  await mkdir(path.join(root, 'docs/evidence/v2'), { recursive: true });
  await writeFile(path.join(root, manifest.review.receipt), JSON.stringify(receipt));
  return { manifest, receipt };
}
