import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { parse } from 'yaml';

const bash = process.platform === 'win32' && existsSync('C:/Program Files/Git/bin/bash.exe')
  ? 'C:/Program Files/Git/bin/bash.exe' : 'bash';
const digest = `sha256:${'a'.repeat(64)}`;
const mockCommands = `
trivy() {
  printf 'scan %s\\n' "$*" >> "$TEST_LOG"
  if [[ -n "$FAIL_MATCH" && "$*" == *"$FAIL_MATCH"* ]]; then return 1; fi
}
docker() {
  if [[ "$*" == *'imagetools inspect'* ]]; then
    printf '%s\\n' "$TEST_DIGEST"
  elif [[ "$*" == *'imagetools create'* ]]; then
    printf 'promote %s\\n' "$*" >> "$TEST_LOG"
  else
    return 2
  fi
}
export -f trivy docker
bash "$@"
`;

function run(script, args, failMatch = '') {
  const dir = mkdtempSync(join(tmpdir(), 'stato-security-test-'));
  const log = join(dir, 'commands.log');
  try {
    const result = spawnSync(bash, ['-c', mockCommands, 'test', script, ...args], {
      encoding: 'utf8',
      env: { ...process.env, TEST_LOG: log.replaceAll('\\', '/'), TEST_DIGEST: digest, FAIL_MATCH: failMatch },
    });
    assert.ifError(result.error);
    return { ...result, lines: existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('mutable references are rejected before scanning', () => {
  const result = run('scripts/check-container-security.sh', ['example/backend:latest', 'linux/amd64']);
  assert.notEqual(result.status, 0);
  assert.deepEqual(result.lines, []);
});

test('a failed architecture blocks the gate and every architecture is checked', () => {
  const result = run('scripts/check-container-security.sh', [`example/backend@${digest}`, 'linux/amd64,linux/arm64'], 'linux/amd64');
  assert.notEqual(result.status, 0);
  assert.equal(result.lines.length, 2);
  assert.match(result.lines[1], /--platform linux\/arm64/);
  for (const line of result.lines) {
    assert.match(line, /--severity HIGH,CRITICAL --ignore-unfixed --exit-code 1/);
  }
});

test('successful scans allow the gate', () => {
  const result = run('scripts/check-container-security.sh', [`example/backend@${digest}`, 'linux/amd64,linux/arm64']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.lines.length, 2);
});

test('a failure in a later image prevents every latest promotion', () => {
  const result = run('scripts/promote-scanned-release.sh', ['1.9.1', 'example/backend', 'example/backup'], 'example/backup@');
  assert.notEqual(result.status, 0);
  assert.equal(result.lines.filter((line) => line.startsWith('scan ')).length, 4);
  assert.equal(result.lines.filter((line) => line.startsWith('promote ')).length, 0);
});

test('promotion reuses the scanned digests after all images pass', () => {
  const result = run('scripts/promote-scanned-release.sh', ['1.9.1', 'Example/Backend', 'example/backup']);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.lines.map((line) => line.split(' ')[0]), ['scan', 'scan', 'scan', 'scan', 'promote', 'promote']);
  assert.equal(result.lines[4], `promote buildx imagetools create --tag example/backend:latest example/backend@${digest}`);
  assert.equal(result.lines[5], `promote buildx imagetools create --tag example/backup:latest example/backup@${digest}`);
});

test('invalid release versions cannot be promoted', () => {
  const result = run('scripts/promote-scanned-release.sh', ['1.9.1;invalid', 'example/backend']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Release version must be a stable version/);
  assert.deepEqual(result.lines, []);
});

test('missing image repositories produce an actionable error', () => {
  const result = run('scripts/promote-scanned-release.sh', ['1.9.1']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /At least one image repository is required/);
  assert.deepEqual(result.lines, []);
});

test('backup uses the same Debian release for PostgreSQL clients and runner', () => {
  const dockerfile = readFileSync(new URL('../backup/Dockerfile', import.meta.url), 'utf8');
  const client = /^FROM postgres:\d+-([a-z]+) AS postgres-client\s*$/m.exec(dockerfile);
  const runner = /^FROM debian:([a-z]+)-slim AS runner\s*$/m.exec(dockerfile);
  assert.ok(client && runner, 'both backup stages must pin their Debian release');
  assert.equal(client[1], runner[1]);
});

test('empty or malformed platform lists cannot skip a scan', () => {
  for (const list of [',', 'linux/amd64,', 'linux/amd64\nlinux/arm64', 'linux/unknown']) {
    const result = run('scripts/check-container-security.sh', ['example/backend@' + digest, list]);
    assert.notEqual(result.status, 0, JSON.stringify(list));
    assert.deepEqual(result.lines, []);
  }
});

test('frontend arguments survive a CRLF in the API URL and cannot inject extra options', () => {
  const action = parse(readFileSync(new URL('../.github/actions/publish-scanned-image/action.yml', import.meta.url), 'utf8'));
  const prepare = action.runs.steps.find(step => step.id === 'frontend');
  const build = action.runs.steps.find(step => step.id === 'build');
  function execute(base, mode) {
    const dir = mkdtempSync(join(tmpdir(), 'stato-frontend-test-'));
    const output = join(dir, 'output');
    try {
      const result = spawnSync(bash, ['-c', prepare.run], {
        encoding: 'utf8',
        env: { ...process.env, GITHUB_OUTPUT: output.replaceAll('\\', '/'), API_BASE: base, MODE: mode },
      });
      assert.ifError(result.error);
      return { ...result, output: existsSync(output) ? readFileSync(output, 'utf8') : '' };
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  assert.equal(build.with['build-args'], '${{ steps.frontend.outputs.args }}');
  for (const mode of ['direct', 'direct-dev', 'proxy']) {
    const result = execute('https://example.org/api\r\n', mode);
    assert.equal(result.status, 0, result.stderr);
    const [url, config, start, ...args] = result.output.trim().split(/\r?\n/);
    assert.equal(url, 'api=https://example.org/api');
    assert.equal(config, 'config=frontend/nginx.' + mode.replace('-', '.') + '.conf');
    assert.equal(start, 'args<<EOF');
    assert.equal(args.pop(), 'EOF');
    assert.deepEqual(args, ['VITE_API_BASE_URL', 'VITE_ENABLE_DEV_TOOLS', 'VITE_DEMO_MODE', 'VITE_COMMIT_SHA', 'NGINX_MODE']);
    assert.deepEqual(Object.keys(build.env), args);
  }
  assert.notEqual(execute('/api\nNGINX_MODE=direct', 'proxy').status, 0);
  assert.notEqual(execute('/api', 'unknown').status, 0);
});
