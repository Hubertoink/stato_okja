import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { parse } from 'yaml';
import { communityDaysLeft, runtimeBranch } from './check-alpine-support.mjs';

const bash = process.platform === 'win32' && existsSync('C:/Program Files/Git/bin/bash.exe')
  ? 'C:/Program Files/Git/bin/bash.exe' : 'bash';
const digest = `sha256:${'a'.repeat(64)}`;
const mockCommands = `
trivy() {
  printf 'scan %s\\n' "$*" >> "$TEST_LOG"
  arch=amd64
  if [[ "$*" == *linux/arm64* ]]; then arch=arm64; fi
  printf '{"Metadata":{"ImageConfig":{"architecture":"%s"}},"Results":[{"Class":"os-pkgs","Type":"debian","Packages":[{"Name":"libc6"}]},{"Type":"node-pkg","Packages":[{"Name":"sharp"}]}]}' "$arch"
  if [[ -n "$FAIL_MATCH" && "$*" == *"$FAIL_MATCH"* ]]; then return 1; fi
}
docker() {
  if [[ "$*" == *'imagetools inspect'* ]]; then
    printf '%s\\n' "$TEST_DIGEST"
  elif [[ "$*" == *'imagetools create'* ]]; then
    printf 'promote %s\\n' "$*" >> "$TEST_LOG"
  elif [[ "$1" == create ]]; then
    echo "$3"
  elif [[ "$1" == cp ]]; then
    printf 'config %s\\n' "$2" >> "$TEST_LOG"
    if [[ -n "$FAIL_MATCH" && "$2" == *"$FAIL_MATCH"* ]]; then
      # A valid upstream in a different location must not mask external API routing.
      printf 'location /api/ {\\nproxy_pass https://external.example/api/;\\n}\\nlocation /other/ {\\nproxy_pass http://backend:3000/api/;\\n}\\n' > "$3"
    else
      printf 'location /api/ {\\nproxy_pass http://backend:3000/api/;\\n}\\n' > "$3"
    fi
  elif [[ "$1" != rm ]]; then
    return 2
  fi
}
export -f trivy docker
bash "$@"
`;

function runBash(args, env = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'stato-security-test-'));
  const log = join(dir, 'commands.log').replaceAll('\\', '/');
  try {
    const result = spawnSync(bash, args, {
      encoding: 'utf8',
      env: { ...process.env, TEST_LOG: log, GITHUB_OUTPUT: log, ...env },
    });
    assert.ifError(result.error);
    return { ...result, lines: existsSync(log) ? readFileSync(log, 'utf8').trim().split(/\r?\n/) : [] };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function run(script, args, failMatch = '') {
  return runBash(['-c', mockCommands, 'test', script, ...args], { TEST_DIGEST: digest, FAIL_MATCH: failMatch });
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

test('target Node modules and PostgreSQL clients match their Alpine runtime', () => {
  for (const [service, prefix] of [['backend', 'node:24-alpine'], ['backup', 'postgres:16-alpine']]) {
    const file = readFileSync(new URL('../' + service + '/Dockerfile', import.meta.url), 'utf8');
    assert.ok(file.includes('FROM ' + prefix + runtimeBranch(file) + ' AS '), service);
  }
});

test('community support expires separately from Alpine main', () => {
  const branch = { rel_branch: 'v3.25', eol_date: '2028-11-01', repos: [{ name: 'community', eol_date: '2027-05-01' }] };
  const data = { release_branches: [branch] };
  assert.equal(communityDaysLeft(data, '3.25', Date.parse('2027-04-01')), 30);
  assert.equal(communityDaysLeft(data, '3.25', Date.parse('2027-05-01')), 0);
  assert.throws(() => communityDaysLeft(data, '3.26'), /community/);
  assert.throws(() => runtimeBranch('FROM alpine:latest'), /Alpine/);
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
    return runBash(['-c', prepare.run], { API_BASE: base, MODE: mode });
  }
  assert.equal(build.with['build-args'], '${{ steps.frontend.outputs.args }}');
  for (const mode of ['direct', 'direct-dev', 'proxy']) {
    const result = execute('https://example.org/api\r\n', mode);
    assert.equal(result.status, 0, result.stderr);
    const [url, config, start, ...args] = result.lines;
    assert.equal(url, 'api=https://example.org/api');
    assert.equal(config, 'config=frontend/nginx.' + mode + '.conf');
    assert.equal(start, 'args<<EOF');
    assert.equal(args.pop(), 'EOF');
    assert.deepEqual(args, ['VITE_API_BASE_URL', 'VITE_ENABLE_DEV_TOOLS', 'VITE_DEMO_MODE', 'VITE_COMMIT_SHA', 'NGINX_MODE']);
    assert.deepEqual(Object.keys(build.env), args);
  }
  assert.notEqual(execute('/api\nNGINX_MODE=direct', 'proxy').status, 0);
  assert.notEqual(execute('/api', 'unknown').status, 0);
});

test('latest requires a local frontend API proxy on both release platforms', () => {
  const script = 'scripts/promote-scanned-release.sh';
  const images = ['1.27.2', 'example/stato-backend', 'example/stato-frontend'];
  const blocked = run(script, images, 'arm64:/etc/nginx');
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Missing local API proxy.*linux\/arm64/);
  assert.equal(blocked.lines.filter(line => line.startsWith('config ')).length, 2);
  assert.ok(!blocked.lines.some(line => line.startsWith('promote ')));

  const allowed = run(script, images);
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(allowed.lines.filter(line => line.startsWith('promote ')).length, 2);
});

test('the inventory gate rejects wrong architectures, empty scans and missing runtime packages', () => {
  function verify(service, names, nodePackages = [], arch = 'amd64') {
    const packages = values => values.map(Name => ({ Name }));
    const result = spawnSync(process.execPath, ['scripts/check-image-inventory.mjs', 'linux/amd64', 'stato-' + service + ':security-scan'], {
      input: JSON.stringify({
        Metadata: { ImageConfig: { architecture: arch } },
        Results: [
          { Class: 'os-pkgs', Type: 'alpine', Packages: packages(names) },
          { Type: 'node-pkg', Packages: packages(nodePackages) },
        ],
      }),
    });
    assert.ifError(result.error);
    return result.status;
  }
  assert.equal(verify('backend', ['musl'], ['sharp']), 0);
  assert.equal(verify('frontend', ['musl', 'nginx']), 0);
  assert.equal(verify('backup', ['musl', 'libpq']), 0);
  assert.notEqual(verify('frontend', []), 0);
  assert.notEqual(verify('frontend', ['musl', 'nginx'], [], 'arm64'), 0);
  assert.notEqual(verify('backend', ['musl']), 0);
  assert.notEqual(verify('backup', ['musl']), 0);
});
