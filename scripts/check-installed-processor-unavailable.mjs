import { Buffer } from 'node:buffer';
import { randomBytes } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { isAbsolute, join } from 'node:path';
import process from 'node:process';
import { URL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { hostedAssistantProfile } from './hosted-assistant-profile.mjs';

const historyPath = '/api/v1/assistant/history';
const sessionPath = '/api/v1/auth/session';
const resourcePath = '/api/v1/resources';
const proofPattern = /^[A-Za-z0-9_-]{43}$/u;
const maximumResponseBytes = 1024 * 1024;
let stage = 'runner';
let httpStatus;

function requireCheck(value) {
  if (!value) throw new Error('Installed processor check failed');
}

function application(platform, phase, initialSession) {
  const compose = platform === 'compose';
  const origin = compose ? 'http://localhost:18080' : 'https://stackplore.test';
  const authority = new URL(origin).host;
  const port = compose ? 18080 : phase === 'off' ? 18081 : 18082;
  const cookies = new Map(initialSession ? [['stackplore_session', initialSession]] : []);
  const edgeHeaders = compose
    ? {}
    : {
        'X-Forwarded-For': '192.0.2.25',
        'X-Forwarded-Host': authority,
        'X-Forwarded-Proto': 'https',
      };

  async function request(path, { body, headers, anonymous = false, status = 200 } = {}) {
    httpStatus = undefined;
    const data = body === undefined ? undefined : JSON.stringify(body);
    const cookie = [...cookies].map(([name, value]) => name + '=' + value).join('; ');
    const response = await new Promise((resolve, reject) => {
      const client = httpRequest(
        {
          hostname: '127.0.0.1',
          port,
          path,
          method: data === undefined ? 'GET' : 'POST',
          signal: globalThis.AbortSignal.timeout(5_000),
          headers: {
            Host: authority,
            ...edgeHeaders,
            ...(cookie && !anonymous ? { Cookie: cookie } : {}),
            ...(data === undefined
              ? {}
              : {
                  Origin: origin,
                  'Content-Type': 'application/json',
                  'Content-Length': Buffer.byteLength(data),
                }),
            ...headers,
          },
        },
        (reply) => {
          const chunks = [];
          let length = 0;
          reply.on('data', (chunk) => {
            length += chunk.length;
            if (length > maximumResponseBytes) reply.destroy(new Error('Response too large'));
            else chunks.push(chunk);
          });
          reply.once('error', reject);
          reply.once('end', () => {
            resolve({
              status: reply.statusCode,
              headers: reply.headers,
              text: Buffer.concat(chunks).toString('utf8'),
            });
          });
        },
      );
      client.once('error', reject);
      client.end(data);
    });
    httpStatus = response.status;
    requireCheck(response.status === status);
    if (!anonymous) {
      for (const header of response.headers['set-cookie'] ?? []) {
        const match = /^(stackplore_(?:session|preauth))=([A-Za-z0-9_-]{43}|);/u.exec(header);
        if (match?.[2]) cookies.set(match[1], match[2]);
        else if (match) cookies.delete(match[1]);
      }
    }
    return response.headers['content-type']?.includes('json')
      ? JSON.parse(response.text)
      : response.text;
  }

  return { request, session: () => cookies.get('stackplore_session') };
}

async function existingSession(platform, phase, file) {
  if (platform === 'helm' && phase === 'off') return undefined;
  const metadata = await lstat(file);
  requireCheck(metadata.isFile() && metadata.size <= 4096);
  const contents = await readFile(file, 'utf8');
  if (platform === 'helm') return contents;
  return contents
    .split('\n')
    .map((line) => line.split('\t'))
    .find((fields) => fields[5] === 'stackplore_session')?.[6];
}

async function verifyProcessor(request, active) {
  stage = 'on_readiness';
  await request('/readyz');
  stage = 'anonymous_history';
  const denied = await request(historyPath, { anonymous: true, status: 401 });
  requireCheck(denied.code === 'unauthenticated');
  stage = 'authorized_history';
  const history = await request(historyPath);
  requireCheck(Array.isArray(history.entries));
  stage = 'synthetic_resource';
  let resource;
  const inventoryDeadline = Date.now() + 20_000;
  do {
    const resources = await request(resourcePath);
    if (resources.availability === 'available') {
      resource = resources.items?.find(
        (item) =>
          item.synthetic === true &&
          item.source_id === 'source_demo' &&
          /^r1_[A-Za-z0-9_-]{43}$/u.test(item.id),
      );
    }
    if (resource) break;
    await delay(500);
  } while (Date.now() < inventoryDeadline);
  requireCheck(resource);
  stage = 'authorized_admission';
  const session = await request(sessionPath);
  requireCheck(session.user?.role === 'administrator' && proofPattern.test(session.csrf_proof));
  const admission = await request('/api/v1/assistant/runs', {
    status: 202,
    headers: {
      'Idempotency-Key': randomBytes(32).toString('hex'),
      'X-Stackplore-CSRF': session.csrf_proof,
    },
    body: {
      source_id: resource.source_id,
      resource_id: resource.id,
      window_minutes: 15,
      locale: 'en',
      question: active
        ? 'Return only one facts section. Copy text exactly from evidence[0].text.records[0].resource_id. Set citations to [evidence[0].id]. No other sections.'
        : 'Explain the selected synthetic resource.',
    },
  });
  const id = admission.run?.id;
  requireCheck(
    /^ar_[0-9a-f]{64}$/u.test(id) && ['queued', 'running'].includes(admission.run.state),
  );
  stage = 'terminal_result';
  let terminal;
  const deadline = Date.now() + (active ? 60_000 : 20_000);
  while (Date.now() < deadline) {
    const snapshot = await request('/api/v1/assistant/runs/' + id);
    requireCheck(snapshot.run?.id === id);
    if (!['queued', 'running'].includes(snapshot.run.state)) {
      terminal = snapshot;
      break;
    }
    await delay(500);
  }
  const expectedState = active ? 'completed' : 'failed';
  requireCheck(terminal?.run?.state === expectedState);
  if (active) {
    stage = 'grounded_answer';
    const [section] = terminal.answer?.sections ?? [];
    const [citation] = terminal.citations ?? [];
    requireCheck(
      terminal.content_state === 'ready' &&
        terminal.answer?.sections?.length === 1 &&
        section?.kind === 'facts' &&
        section.text.trim() === resource.id &&
        section.citations?.length === 1 &&
        section.citations[0] === citation?.id &&
        /^ev_[a-f0-9]{64}$/u.test(citation?.id) &&
        citation.source_id === resource.source_id &&
        citation.resource_id === resource.id,
    );
    stage = 'authorized_citation';
    const citationPath = '/api/v1/assistant/runs/' + id + '/citations/' + citation.id;
    const resolved = await request(citationPath);
    requireCheck(
      resolved.id === citation.id &&
        resolved.source_id === resource.source_id &&
        resolved.resource_id === resource.id,
    );
    const deniedCitation = await request(citationPath, { anonymous: true, status: 401 });
    requireCheck(deniedCitation.code === 'unauthenticated');
  } else {
    requireCheck(
      terminal.content_state === 'unavailable' &&
        !('answer' in terminal) &&
        !('citations' in terminal) &&
        !('coverage' in terminal),
    );
  }
  stage = 'result_history';
  const historyResults = await request(historyPath + '?state=' + expectedState);
  const recorded = historyResults.entries?.find((entry) => entry.id === id);
  // One durable step is reserved before contacting the listener. The charge remains known.
  requireCheck(
    recorded?.state === expectedState &&
      recorded.tool_calls === 1 &&
      recorded.inference_calls === 1 &&
      recorded.usage_uncertain === false,
  );
  stage = 'continued_application_reads';
  await request('/readyz');
  const activeSession = await request(sessionPath);
  const activeResources = await request(resourcePath);
  requireCheck(
    activeSession.user?.id === session.user.id &&
      activeResources.items?.some((item) => item.id === resource.id),
  );
}

async function main() {
  const [platform, phase, ...extras] = process.argv.slice(2);
  requireCheck(
    process.platform === 'linux' &&
      process.env.GITHUB_ACTIONS === 'true' &&
      process.env.RUNNER_ENVIRONMENT === 'github-hosted' &&
      process.env.GITHUB_WORKFLOW === 'verify' &&
      /^[a-f0-9]{40}$/u.test(process.env.GITHUB_SHA ?? '') &&
      extras.length === 0,
  );
  if (platform === 'profile' && phase === undefined) {
    stage = 'fixture_configuration';
    // Reuse the pinned endpoint and configuration for all installation cases.
    const profile = hostedAssistantProfile({
      ...process.env,
      SP_BROWSER_REAL_ASSISTANT: 'true',
      SP_BROWSER_MODES: 'normal-en,normal-fa',
    });
    process.stdout.write(JSON.stringify(profile) + '\n');
    return;
  }
  stage = 'session_fixture';
  requireCheck(
    ['compose', 'helm'].includes(platform) && ['off', 'unavailable', 'active'].includes(phase),
  );
  requireCheck(isAbsolute(process.env.RUNNER_TEMP ?? ''));
  const temp = await realpath(process.env.RUNNER_TEMP);
  const helmFixture = join(temp, 'stackplore-helm-processor');
  if (platform === 'helm') requireCheck((await lstat(helmFixture)).isDirectory());
  const file =
    platform === 'helm' ? join(helmFixture, 'session') : join(temp, 'stackplore-smoke-cookies');
  const initialSession = await existingSession(platform, phase, file);
  requireCheck((platform === 'helm' && phase === 'off') || proofPattern.test(initialSession));
  const app = application(platform, phase, initialSession);
  if (phase === 'off') {
    if (platform === 'helm') {
      stage = 'helm_setup_preflight';
      const proof = process.env.STACKPLORE_INSTALL_BOOTSTRAP_PROOF;
      requireCheck(proofPattern.test(proof));
      const preflight = await app.request('/api/v1/auth/preflight', {
        status: 201,
        body: { purpose: 'setup' },
      });
      requireCheck(proofPattern.test(preflight.preauth_proof));
      stage = 'helm_setup_admin';
      await app.request('/api/v1/setup', {
        status: 201,
        headers: { 'X-Stackplore-Preauth': preflight.preauth_proof },
        body: {
          login_name: 'ci_operator',
          display_name: 'CI Operator',
          password: 'Install-7-' + randomBytes(32).toString('base64url') + '!',
          bootstrap_proof: proof,
        },
      });
      requireCheck(proofPattern.test(app.session()));
      await writeFile(file, app.session(), { flag: 'wx', mode: 0o600 });
    }
    stage = 'off_session';
    const session = await app.request(sessionPath);
    requireCheck(session.user?.role === 'administrator');
    stage = 'off_history';
    await app.request(historyPath, { status: 404 });
  } else {
    const active = phase === 'active';
    const imageID = process.env.SP_STAGE9_INSTALL_IMAGE_ID;
    if (active) requireCheck(/^sha256:[a-f0-9]{64}$/u.test(imageID ?? ''));
    await verifyProcessor(app.request, active);
    if (active) {
      stage = 'write_receipt';
      const receipt = {
        schema_version: 1,
        source_revision: process.env.GITHUB_SHA,
        platform,
        image_id: imageID,
        terminal_state: 'completed',
        grounded_answer: true,
        owning_citation: true,
        anonymous_citation_blocked: true,
        history_recorded: true,
        application_reads_preserved: true,
      };
      await mkdir('.tmp', { recursive: true });
      await writeFile(
        '.tmp/installed-processor-' + platform + '.json',
        JSON.stringify(receipt, null, 2) + '\n',
        { flag: 'wx', mode: 0o600 },
      );
    }
  }
  process.stdout.write('Installed processor check passed: ' + platform + ' ' + phase + '\n');
}

main().catch(() => {
  const status = Number.isInteger(httpStatus) ? ' (HTTP ' + httpStatus + ')' : '';
  process.stderr.write('Installed processor check failed: ' + stage + status + '\n');
  process.exitCode = 1;
});
