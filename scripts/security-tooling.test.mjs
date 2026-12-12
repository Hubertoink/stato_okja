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
  assert.equal(docker.jobs['security-scan'].permissions['security-events'], 'write');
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
