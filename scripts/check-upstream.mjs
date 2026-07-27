#!/usr/bin/env node
/**
 * Compare known upstream GitHub releases against pinned baselines in
 * docs/upstream-baselines.json and write upstream-report.md when drifts exist.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const baselinesPath = resolve(root, 'docs/upstream-baselines.json');
const baselines = JSON.parse(readFileSync(baselinesPath, 'utf8'));

const token = process.env.GITHUB_TOKEN;
const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'zoneforge-upstream-watch',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

async function latestRelease(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers });
  if (res.status === 404) {
    const tags = await fetch(`https://api.github.com/repos/${repo}/tags?per_page=1`, { headers });
    if (!tags.ok) return null;
    const data = await tags.json();
    return data[0]?.name ?? null;
  }
  if (!res.ok) return null;
  const data = await res.json();
  return data.tag_name ?? null;
}

const drifts = [];
for (const item of baselines.watch) {
  const latest = await latestRelease(item.repo);
  if (!latest) {
    drifts.push({ ...item, latest: '(unavailable)', status: 'check-failed' });
    continue;
  }
  if (latest !== item.baseline) {
    drifts.push({ ...item, latest, status: 'drift' });
  }
}

if (drifts.length === 0) {
  console.log('No upstream drift detected.');
  process.exit(0);
}

const lines = [
  '# Upstream API / SDK watch',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  'Des écarts ont été détectés par rapport aux baselines documentées.',
  '',
  '| Source | Baseline | Latest | Notes |',
  '|---|---|---|---|',
];

for (const d of drifts) {
  lines.push(
    `| [${d.name}](https://github.com/${d.repo}) | \`${d.baseline}\` | \`${d.latest}\` | ${d.notes ?? ''} |`,
  );
}

lines.push(
  '',
  '## Actions',
  '',
  '1. Lire le changelog / release notes upstream',
  '2. Mettre à jour le connecteur ZoneForge concerné',
  '3. Mettre à jour `docs/upstream-baselines.json`',
  '4. Lancer les tests + dry-run publish',
  '',
);

writeFileSync(resolve(root, 'upstream-report.md'), lines.join('\n'));
console.log(`Wrote upstream-report.md (${drifts.length} drift(s))`);
if (existsSync(resolve(root, 'upstream-report.md'))) {
  // keep exit 0 so the issue step can run
}
