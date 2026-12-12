const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { devDependencies } = require('../package.json');

test('only the unused Squirrel installer may be missing from the desktop dependency tree', () => {
  // Check peers explicitly even though .npmrc disables their automatic installation.
  const result = spawnSync(process.execPath, [
    process.env.npm_execpath, 'ls', '--all', '--json', '--legacy-peer-deps=false',
  ], { encoding: 'utf8', windowsHide: true });
  assert.ifError(result.error);
  const tree = JSON.parse(result.stdout);
  assert.equal(tree.name, 'stato-desktop');
  if (result.status === 0) return;

  const version = devDependencies['electron-builder'];
  assert.equal(tree.error?.code, 'ELSPROBLEMS', result.stderr);
  assert.deepEqual(tree.problems, [
    `missing: electron-builder-squirrel-windows@${version}, required by app-builder-lib@${version}`,
  ]);
});
