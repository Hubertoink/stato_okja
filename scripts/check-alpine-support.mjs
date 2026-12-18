// The runtime shell comes from community, which expires earlier than main.
import { readFileSync } from 'node:fs';

export function runtimeBranch(dockerfile) {
  const match = /^FROM alpine:(\d+\.\d+) AS runner\s*$/m.exec(dockerfile);
  if (!match) throw new Error('Expected a pinned Alpine runtime branch');
  return match[1];
}

export function communityDaysLeft(data, version, now = Date.now()) {
  const branch = data.release_branches.find(item => item.rel_branch === 'v' + version);
  const end = Date.parse(branch?.repos.find(repo => repo.name === 'community')?.eol_date);
  if (!Number.isFinite(end)) throw new Error('Unknown Alpine community support window for ' + version);
  return Math.ceil((end - now) / 86_400_000);
}

if (import.meta.main) {
  const response = await fetch('https://alpinelinux.org/releases.json', { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error('Alpine release metadata unavailable, HTTP ' + response.status);
  const metadata = await response.json();
  for (const service of ['frontend', 'backend', 'backup']) {
    const file = readFileSync(new URL('../' + service + '/Dockerfile', import.meta.url), 'utf8');
    const version = runtimeBranch(file);
    const days = communityDaysLeft(metadata, version);
    const message = service + ' uses Alpine ' + version + ' community. Days of support remaining: ' + days;
    process.stdout.write((days <= 0 ? '::error::' : days <= 45 ? '::warning::' : '') + message + '\n');
    if (days <= 0) process.exitCode = 1;
  }
}
