// Empty vulnerability lists are valid only when Trivy detected the runtime.
import assert from 'node:assert/strict';

const [, , platform, image] = process.argv;
const service = image.split('/').at(-1).split(/[:@]/)[0].split('-').at(-1);
process.stdin.setEncoding('utf8');
let json = '';
for await (const chunk of process.stdin) json += chunk;
const { Metadata, Results } = JSON.parse(json);
assert.equal('linux/' + Metadata.ImageConfig.architecture, platform, 'Wrong image architecture');

for (const result of Results) {
  for (const v of result.Vulnerabilities ?? []) {
    process.stdout.write([v.PkgName, v.VulnerabilityID, v.Severity, v.InstalledVersion, v.FixedVersion].join('\t') + '\n');
  }
}

const os = Results.find(result => result.Class === 'os-pkgs');
const installed = new Set(os?.Packages?.map(pkg => pkg.Name));
const has = name => assert(installed.has(name), image + ' missing ' + name + ' in OS inventory');
// Previously published Debian releases can still be checked for manual promotion.
if (os?.Type === 'debian') has('libc6');
else {
  has('musl');
  assert.equal(os.Type, 'alpine');
  if (service === 'backup') has('libpq');
  if (service === 'frontend') has('nginx');
}
if (service === 'backend') {
  assert(Results.some(result => result.Type === 'node-pkg' && result.Packages.some(pkg => pkg.Name === 'sharp')),
    image + ' missing sharp in Node inventory');
}
process.stdout.write(image + ' (' + platform + ') verified ' + installed.size + ' OS packages\n');
