import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { isGeneratedFile } from '../.github/skills/impeccable/scripts/lib/is-generated.mjs';
import { extractVariant } from '../.github/skills/impeccable/scripts/live-accept.mjs';
import { parseSvelteComponentFile } from '../.github/skills/impeccable/scripts/live/svelte-component.mjs';

const config = path => parse(readFileSync(new URL('../.github/' + path, import.meta.url), 'utf8'));

test('workflows and composite builds use pinned external actions', () => {
  const files = readdirSync(new URL('../.github/workflows/', import.meta.url));
  const jobs = files.flatMap(file => Object.values(config('workflows/' + file).jobs));
  const steps = jobs.flatMap(job => job.steps || []).concat(config('actions/publish-scanned-image/action.yml').runs.steps);
  for (const { uses } of steps) {
    if (uses && !uses.startsWith('./')) assert.match(uses, /@[a-f0-9]{40}$/);
  }
  const docker = config('workflows/docker-images.yml');
  assert.deepEqual(docker.permissions, { contents: 'read' });
  assert.equal(docker.jobs['pr-images'].permissions, undefined);
  const sbom = docker.jobs['security-scan'].steps.find(step => step.uses?.startsWith('anchore/sbom-action@'));
  assert.equal(sbom.with['upload-release-assets'], false);
  assert.equal(docker.jobs['image-security'].permissions['security-events'], 'write');
  assert.equal(docker.jobs['github-release'].permissions.contents, 'write');
});

test('security updates track the matching runtime groups and keep majors separate', () => {
  const { updates } = config('dependabot.yml');
  const { groups } = updates.find(update => update.directory === '/' && update['package-ecosystem'] === 'npm');
  for (const area of ['frontend', 'backend', 'nestjs']) {
    const security = groups['security-' + area];
    const versions = groups[area === 'nestjs' ? area : area + '-runtime'];
    assert.equal(security['applies-to'], 'security-updates');
    assert.deepEqual(security.patterns, versions.patterns);
  }
  for (const update of updates) {
    for (const group of Object.values(update.groups || {})) {
      assert.deepEqual(group['update-types'], ['minor', 'patch']);
    }
  }
});

test('local design tools distinguish ignored files and literal variant markers', () => {
  assert.equal(isGeneratedFile('node_modules/local-tool.js'), true);
  assert.equal(isGeneratedFile('package.json'), false);
  const lines = ['<style>.a {color: red}</style><div data-impeccable-variant="2"><b>Two</b></div>'];
  const block = { start: 0, end: 0 };
  assert.deepEqual(extractVariant(lines, block, 2), ['<b>Two</b>']);
  assert.equal(extractVariant(lines, block, '2.'), null);
  const inline = ['<div data-impeccable-variant="2"><pre>A<style>.x{}</style>B<style />C<style>', 'p{}', '</style>D</pre></div>'];
  assert.deepEqual(extractVariant(inline, { start: 0, end: 2 }, 2), ['<pre>ABCD</pre>']);
  const page = parseSvelteComponentFile('<script>let n = 1;</script\t\n data-end><p>{n}</p><style>p{}</style >');
  assert.equal(page.markup, '<p>{n}</p>');
  assert.deepEqual(page.cssLines, ['p{}']);
});

test('both native scans block publication and preserve unfiltered reports', () => {
  const { jobs } = config('workflows/docker-images.yml');
  const scan = jobs['image-security'];
  assert.deepEqual(scan.strategy.matrix.include, [
    { arch: 'amd64', runner: 'ubuntu-latest' },
    { arch: 'arm64', runner: 'ubuntu-24.04-arm' },
  ]);
  assert.equal(scan['runs-on'], '${{ matrix.runner }}');
  assert.equal(scan.strategy['fail-fast'], false);
  const builds = scan.steps.filter(step => step.with?.load);
  assert.equal(builds.length, 3);
  for (const { with: options } of builds) {
    assert.equal(options.platforms, 'linux/${{ matrix.arch }}');
    assert.equal(options.pull, true);
    assert.equal(options['no-cache-filters'], 'runner');
    const report = scan.steps.find(step => step.with?.['image-ref'] === options.tags);
    assert.equal(report.with['ignore-unfixed'], false);
    assert.equal(report.with.severity, 'UNKNOWN,LOW,MEDIUM,HIGH,CRITICAL');
  }
  assert.ok(scan.steps.some(step => step.with?.path === 'trivy-*.sarif'));
  const gate = scan.steps.find(step => step.run?.includes('trivy image')).run;
  assert.match(gate, /--severity HIGH,CRITICAL/);
  assert.match(gate, /--ignore-unfixed --exit-code 1/);
  assert.match(gate, /--list-all-pkgs/);
  assert.match(gate, /ImageConfig\.architecture == \$arch/);
  assert.match(gate, /"alpine".*"musl"/);
  assert.match(gate, /"node-pkg".*"sharp"/);
  const check = jobs['security-scan'];
  assert.deepEqual(check.needs, ['image-security']);
  assert.equal(check.if, 'always()');
  assert.equal(check.steps[0].env.RESULT, '${{ needs.image-security.result }}');
  assert.match(check.steps[0].run, /= success/);
  for (const job of Object.values(jobs)) {
    if (job.steps.some(step => step.uses === './.github/actions/publish-scanned-image')) {
      assert.ok(job.needs.includes('security-scan'));
    }
  }
});

test('only the promotion jobs may assign latest', () => {
  const { jobs } = config('workflows/docker-images.yml');
  for (const name of ['frontend', 'frontend-stack', 'frontend-onprem', 'backend', 'backup']) {
    const meta = jobs[name].steps.find(step => step.uses?.startsWith('docker/metadata-action@'));
    assert.equal(meta.with.flavor, 'latest=false');
    assert.doesNotMatch(meta.with.tags, /value=latest/);
  }
  for (const name of ['promote-latest', 'manual-promote-latest']) {
    assert.ok(jobs[name].steps.some(step => step.run?.includes('scripts/promote-scanned-release.sh')));
  }
});
